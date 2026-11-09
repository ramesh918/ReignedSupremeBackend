const moment = require('moment-timezone');
const goals = require('../models/Goals');
const monthlyGoals = require('../models/monthlyGoals');
const weeklyGoals = require('../models/weeklyGoals');
const habits = require('../models/habits');

/**
 * POST /plan/init
 * Initialize a 3-month plan under an existing goal.
 *
 * Body:
 * {
 *   goalId: string,
 *   startDate: string (ISO date),
 *   monthlyGoals: [
 *     { title: string, description: string },
 *     { title: string, description: string },
 *     { title: string, description: string }
 *   ],
 *   generateWeeks: boolean (optional, default false)
 * }
 *
 * If generateWeeks is true, 4 weekly goal placeholders are auto-created per month.
 */
exports.initPlan = async (req, res) => {
  try {
    const {
      goalId,
      startDate,
      monthlyGoals: monthlyData,
      generateWeeks = false,
      generateDailyHabits = false,
      habitStartTime = '09:00',
      habitEndTime = '10:00',
      habitCategory = 'important',
      productionCare = [],
      timezone = 'UTC',
    } = req.body;
    const userId = req.user._id;

    if (!goalId) return res.status(400).json({ error: 'goalId is required' });
    if (!startDate) return res.status(400).json({ error: 'startDate is required' });
    if (!monthlyData || !Array.isArray(monthlyData) || monthlyData.length === 0) {
      return res.status(400).json({ error: 'monthlyGoals array is required' });
    }
    if (monthlyData.length > 12) {
      return res.status(400).json({ error: 'Maximum 12 monthly goals allowed' });
    }

    const planStart = moment.tz(startDate, 'YYYY-MM-DD', timezone);
    if (!planStart.isValid()) return res.status(400).json({ error: 'Invalid startDate' });

    const goal = await goals.findOne({ _id: goalId, userId });
    if (!goal) return res.status(404).json({ error: 'Goal not found' });

    // daily habits require weekly slots
    const shouldGenerateWeeks = generateWeeks || generateDailyHabits;

    const [startHour, startMin] = habitStartTime.split(':').map(Number);
    const [endHour, endMin] = habitEndTime.split(':').map(Number);
    const plannedMinutes = (endHour * 60 + endMin) - (startHour * 60 + startMin);
    if (generateDailyHabits && plannedMinutes <= 0) {
      return res.status(400).json({ error: 'Habit end time must be after start time' });
    }

    const createdMonths = [];

    for (let i = 0; i < monthlyData.length; i++) {
      const monthStart = planStart.clone().add(i * 30, 'days');
      const monthEnd = monthStart.clone().add(29, 'days');

      const monthlyGoal = await monthlyGoals.create({
        title: monthlyData[i].title,
        description: monthlyData[i].description || '',
        startDate: monthStart.toDate(),
        targetDate: monthEnd.toDate(),
        status: 'ToDo',
        userId,
        goalId,
        productionCare,
      });

      const createdWeeks = [];

      if (shouldGenerateWeeks) {
        for (let w = 0; w < 4; w++) {
          const weekStart = monthStart.clone().add(w * 7, 'days');
          const weekEnd = weekStart.clone().add(6, 'days');

          const weeklyGoal = await weeklyGoals.create({
            title: `Week ${w + 1}`,
            description: `${monthlyData[i].title} - Week ${w + 1}`,
            startDate: weekStart.toDate(),
            targetDate: weekEnd.toDate(),
            status: 'ToDo',
            userId,
            monthlyGoalId: monthlyGoal._id,
          });

          if (generateDailyHabits) {
            for (let d = 0; d < 7; d++) {
              const dayDate = weekStart.clone().add(d, 'days');
              const dateString = dayDate.format('YYYY-MM-DD');
              const startTime = moment.utc(`${dateString}T${String(startHour).padStart(2, '0')}:${String(startMin).padStart(2, '0')}:00Z`).toDate();
              const endTime = moment.utc(`${dateString}T${String(endHour).padStart(2, '0')}:${String(endMin).padStart(2, '0')}:00Z`).toDate();
              await habits.create({
                title: `Day ${d + 1}`,
                description: `${monthlyData[i].title} - Week ${w + 1} - Day ${d + 1}`,
                plannedPeriodInMinutes: plannedMinutes,
                startTime: startTime,
                endTime: endTime,
                location: 'Home',
                isDone: false,
                userId,
                weeklyGoalId: weeklyGoal._id,
                category: habitCategory,
                productionCare,
              });
            }
          }

          createdWeeks.push(weeklyGoal);
        }
      }

      createdMonths.push({ ...monthlyGoal.toObject(), weeks: createdWeeks });
    }

    res.status(201).json({
      message: 'Plan initialized successfully',
      goal,
      months: createdMonths,
    });
  } catch (error) {
    console.error('initPlan error:', error);
    res.status(500).json({ error: error.message });
  }
};

/**
 * GET /plan/:goalId
 * Returns the full hierarchy for a goal:
 *   goal → monthly goals → weekly goals (with habit count + done count + progress %)
 */
exports.getPlan = async (req, res) => {
  try {
    const { goalId } = req.params;
    const userId = req.user._id;

    const goal = await goals.findOne({ _id: goalId, userId });
    if (!goal) return res.status(404).json({ error: 'Goal not found' });

    const months = await monthlyGoals.find({ goalId, userId }).sort({ startDate: 1 });

    const monthsWithWeeks = await Promise.all(
      months.map(async (month) => {
        const weeks = await weeklyGoals.find({ monthlyGoalId: month._id, userId }).sort({ startDate: 1 });

        const weeksWithStats = await Promise.all(
          weeks.map(async (week) => {
            const habitCount = await habits.countDocuments({ weeklyGoalId: week._id });
            const doneCount = await habits.countDocuments({ weeklyGoalId: week._id, isDone: true });
            return {
              ...week.toObject(),
              habitCount,
              doneCount,
              progress: habitCount > 0 ? Math.round((doneCount / habitCount) * 100) : 0,
            };
          })
        );

        const totalHabits = weeksWithStats.reduce((sum, w) => sum + w.habitCount, 0);
        const totalDone = weeksWithStats.reduce((sum, w) => sum + w.doneCount, 0);

        return {
          ...month.toObject(),
          weeks: weeksWithStats,
          totalHabits,
          totalDone,
          progress: totalHabits > 0 ? Math.round((totalDone / totalHabits) * 100) : 0,
        };
      })
    );

    res.status(200).json({ goal, months: monthsWithWeeks });
  } catch (error) {
    console.error('getPlan error:', error);
    res.status(500).json({ error: error.message });
  }
};
