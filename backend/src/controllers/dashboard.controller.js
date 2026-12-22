const db = require('../config/database');

async function getSummary(req, res) {
    try {
        const userId = req.session.user.id;

        const [rows] = await db.execute(
            `SELECT
                COALESCE(
                    SUM(CASE
                        WHEN type = 'income' THEN amount
                        ELSE 0
                    END), 0
                ) AS total_income,

                COALESCE(
                    SUM(CASE
                        WHEN type = 'expense' THEN amount
                        ELSE 0
                    END), 0
                ) AS total_expenses,

                COALESCE(
                    SUM(CASE
                        WHEN type = 'income' THEN amount
                        WHEN type = 'expense' THEN -amount
                        ELSE 0
                    END), 0
                ) AS balance,

                COUNT(*) AS total_transactions

             FROM transactions

             WHERE user_id = ?
             AND transaction_date >= DATE_FORMAT(CURDATE(), '%Y-%m-01')
             AND transaction_date < DATE_ADD(
                 LAST_DAY(CURDATE()),
                 INTERVAL 1 DAY
             )`,
            [userId]
        );

        return res.status(200).json({
            status: 'success',
            data: {
                summary: rows[0]
            }
        });

    } catch (error) {
        console.error('Get dashboard summary error:', error);

        return res.status(500).json({
            status: 'error',
            message: 'Internal server error.'
        });
    }
}

async function getRecentTransactions(req, res) {
    try {
        const userId = req.session.user.id;

        const [transactions] = await db.execute(
            `SELECT
                t.id,
                t.type,
                t.amount,
                t.description,
                t.transaction_date,
                c.name AS category_name,
                c.color AS category_color
             FROM transactions t
             INNER JOIN categories c
                ON t.category_id = c.id
             WHERE t.user_id = ?
             ORDER BY t.transaction_date DESC, t.id DESC
             LIMIT 5`,
            [userId]
        );

        return res.status(200).json({
            status: 'success',
            data: {
                transactions
            }
        });

    } catch (error) {
        console.error('Get recent transactions error:', error);

        return res.status(500).json({
            status: 'error',
            message: 'Internal server error.'
        });
    }
}

async function getMonthlyStatistics(req, res) {
    try {
        const userId = req.session.user.id;

        const [statistics] = await db.execute(
            `SELECT
                DATE_FORMAT(transaction_date, '%Y-%m') AS month,

                COALESCE(
                    SUM(CASE
                        WHEN type = 'income' THEN amount
                        ELSE 0
                    END), 0
                ) AS total_income,

                COALESCE(
                    SUM(CASE
                        WHEN type = 'expense' THEN amount
                        ELSE 0
                    END), 0
                ) AS total_expenses

             FROM transactions

             WHERE user_id = ?
             AND transaction_date >= DATE_FORMAT(
                 DATE_SUB(CURDATE(), INTERVAL 5 MONTH),
                 '%Y-%m-01'
             )

             GROUP BY DATE_FORMAT(transaction_date, '%Y-%m')
             ORDER BY month ASC`,
            [userId]
        );

        return res.status(200).json({
            status: 'success',
            data: {
                statistics
            }
        });

    } catch (error) {
        console.error('Get monthly statistics error:', error);

        return res.status(500).json({
            status: 'error',
            message: 'Internal server error.'
        });
    }
}

module.exports = {
    getSummary,
    getRecentTransactions,
    getMonthlyStatistics
};
