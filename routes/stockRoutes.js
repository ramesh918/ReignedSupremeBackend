const express = require('express');
const router = express.Router();
const stockController = require('../controllers/stockController');
const authenticate = require('../middleware/authMiddleware');

router.post('/stocks', authenticate, stockController.createStock);
router.get('/stocks', authenticate, stockController.getStocks);
router.put('/stocks/:id', authenticate, stockController.updateStock);
router.delete('/stocks/:id', authenticate, stockController.deleteStock);

module.exports = router;
