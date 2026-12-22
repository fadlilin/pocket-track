const express = require('express');

const router = express.Router();

const transactionController = require('../controllers/transaction.controller');
const authenticate = require('../middleware/auth.middleware');

// Get all transactions
router.get('/', authenticate, transactionController.getTransactions);

// Create transaction
router.post('/', authenticate, transactionController.createTransaction);

module.exports = router;
