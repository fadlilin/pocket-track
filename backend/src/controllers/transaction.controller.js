const db = require('../config/database');

// Create transaction
async function createTransaction(req, res) {
    try {
        const userId = req.session.user.id;

        const {
            category_id,
            type,
            amount,
            description,
            transaction_date
        } = req.body || {};

        // Validate required fields
        if (
            category_id === undefined ||
            !type ||
            amount === undefined ||
            !transaction_date
        ) {
            return res.status(400).json({
                status: 'error',
                message: 'Category, type, amount, and date are required.'
            });
        }

        // Validate category ID
        const categoryId = Number(category_id);

        if (!Number.isSafeInteger(categoryId) || categoryId <= 0) {
            return res.status(400).json({
                status: 'error',
                message: 'Invalid category ID.'
            });
        }

        // Validate transaction type
        if (!['income', 'expense'].includes(type)) {
            return res.status(400).json({
                status: 'error',
                message: 'Type must be income or expense.'
            });
        }

        // Validate amount
        const parsedAmount = Number(amount);

        if (
            !Number.isFinite(parsedAmount) ||
            parsedAmount <= 0 ||
            !/^\d{1,13}(\.\d{1,2})?$/.test(String(amount))
        ) {
            return res.status(400).json({
                status: 'error',
                message: 'Amount must be a positive number with up to 2 decimal places.'
            });
        }

        // Validate date format and actual calendar date
        const validDate =
            typeof transaction_date === 'string' &&
            /^\d{4}-\d{2}-\d{2}$/.test(transaction_date) &&
            (() => {
                const date = new Date(`${transaction_date}T00:00:00Z`);
                return !Number.isNaN(date.getTime()) &&
                    date.toISOString().slice(0, 10) === transaction_date;
            })();

        if (!validDate) {
            return res.status(400).json({
                status: 'error',
                message: 'Date must use a valid YYYY-MM-DD format.'
            });
        }

        if (
            description !== undefined &&
            description !== null &&
            typeof description !== 'string'
        ) {
            return res.status(400).json({
                status: 'error',
                message: 'Description must be a string.'
            });
        }

        // Check category ownership and type
        const [categories] = await db.execute(
            `SELECT id FROM categories
             WHERE id = ? AND user_id = ? AND type = ?`,
            [categoryId, userId, type]
        );

        if (categories.length === 0) {
            return res.status(400).json({
                status: 'error',
                message: 'Category does not exist or does not match the transaction type.'
            });
        }

        // Insert transaction
        const [result] = await db.execute(
            `INSERT INTO transactions
             (user_id, category_id, type, amount, description, transaction_date)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [
                userId,
                categoryId,
                type,
                parsedAmount,
                description?.trim() || null,
                transaction_date
            ]
        );

        return res.status(201).json({
            status: 'success',
            message: 'Transaction created successfully.',
            data: {
                id: result.insertId,
                category_id: categoryId,
                type,
                amount: parsedAmount,
                description: description?.trim() || null,
                transaction_date
            }
        });

    } catch (error) {
        console.error('Create transaction error:', error);

        return res.status(500).json({
            status: 'error',
            message: 'Internal server error.'
        });
    }
}

// Get all transactions belonging to logged-in user
async function getTransactions(req, res) {
    try {
        const userId = req.session.user.id;

        const [transactions] = await db.execute(
            `SELECT
                t.id,
                t.type,
                t.amount,
                t.description,
                t.transaction_date,
                t.created_at,
                c.id AS category_id,
                c.name AS category_name,
                c.color AS category_color
             FROM transactions t
             INNER JOIN categories c ON t.category_id = c.id
             WHERE t.user_id = ?
             ORDER BY t.transaction_date DESC, t.id DESC`,
            [userId]
        );

        return res.status(200).json({
            status: 'success',
            data: {
                transactions
            }
        });

    } catch (error) {
        console.error('Get transactions error:', error);

        return res.status(500).json({
            status: 'error',
            message: 'Internal server error.'
        });
    }
}

module.exports = {
    createTransaction,
    getTransactions
};
