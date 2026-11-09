require('dotenv').config();

const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const fs = require('fs');
const path = require('path');
const connectToMongoDB = require('./db');
const userRoutes = require('./routes/user');
const choicesRoutes = require('./routes/choicesRoutes');
const goalsRoutes = require('./routes/goalsRoutes');
const goalsUpdateRoutes = require('./routes/goalsUpdateRoutes');
const monthlyGoalsRoutes = require('./routes/monthlyGoalsRoutes');
const habitsRoutes = require('./routes/habitRoutes');
const observationRoutes = require('./routes/observationRoutes');
const weeklyRoutes = require('./routes/weeklyGoalsRoutes');
const planRoutes = require('./routes/planRoutes');
const expenseRoutes = require('./routes/expenseRoutes');
const budgetRoutes = require('./routes/budgetRoutes');
const journalRoutes = require('./routes/journalRoutes');
const contactRoutes = require('./routes/contactRoutes');
const learningRoutes = require('./routes/learningRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const kantakaSodhanaRoutes = require('./routes/kantakaSodhanaRoutes');
const threatRoutes = require('./routes/threatRoutes');
const ideaRoutes = require('./routes/ideaRoutes');
const patternRoutes = require('./routes/patternRoutes');

const app = express();

const accessLogStream = fs.createWriteStream(path.join(__dirname, 'access.log'), { flags: 'a' });
app.use(morgan('combined', { stream: accessLogStream }));
app.use(morgan('dev'));

app.use(express.json());
app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (mobile apps, curl, Postman)
    if (!origin) return callback(null, true);
    // Allow any localhost port in development
    if (/^http:\/\/localhost(:\d+)?$/.test(origin)) return callback(null, true);
    // Allow configured production origin
    if (origin === process.env.CORS_ORIGIN) return callback(null, true);
    callback(new Error('Not allowed by CORS'));
  },
  credentials: true,
}));

app.use(userRoutes);
app.use(choicesRoutes);
app.use(goalsRoutes);
app.use(monthlyGoalsRoutes);
app.use(habitsRoutes);
app.use(observationRoutes);
app.use(goalsUpdateRoutes);
app.use(weeklyRoutes);
app.use(planRoutes);
app.use(expenseRoutes);
app.use(budgetRoutes);
app.use(journalRoutes);
app.use(contactRoutes);
app.use(learningRoutes);
app.use(dashboardRoutes);
app.use(kantakaSodhanaRoutes);
app.use(threatRoutes);
app.use(ideaRoutes);
app.use(patternRoutes);

const PORT = process.env.PORT || 3000;

const startServer = async () => {
  await connectToMongoDB();
  app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
};

startServer();
