const express = require('express');
const router = express.Router();
const Transaction = require('../models/Transaction');
const { authMiddleware } = require('../middleware/auth');

// Middleware to ensure user is logged in
router.use(authMiddleware);

// GET /api/finance - Get all transactions for the user
router.get('/', async (req, res) => {
    try {
        const transactions = await Transaction.find({ userId: req.userId }).sort({ date: -1 });
        res.json(transactions);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// POST /api/finance - Create a new transaction
router.post('/', async (req, res) => {
    try {
        const { type, amount, category, date, description } = req.body;
        
        // Validate required fields
        if (!type || !amount || !category) {
            return res.status(400).json({ message: 'Please provide type, amount, and category' });
        }

        const transaction = new Transaction({
            userId: req.userId,
            type,
            amount,
            category,
            date: date || new Date(),
            description
        });
        const newTransaction = await transaction.save();
        res.status(201).json(newTransaction);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

// DELETE /api/finance/:id - Delete a transaction
router.delete('/:id', async (req, res) => {
    try {
        const transaction = await Transaction.findOneAndDelete({ _id: req.params.id, userId: req.userId });
        if (!transaction) return res.status(404).json({ message: 'Transaction not found' });
        res.json({ message: 'Transaction deleted' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

module.exports = router;
