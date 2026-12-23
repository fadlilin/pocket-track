const db = require('../config/database');

// Get all categories belonging to the logged-in user
async function getCategories(req, res) {
    try {
        const userId = req.session.user.id;

        const [categories] = await db.execute(
            `SELECT id, name, type, color, created_at
            FROM categories
            WHERE user_id = ?
            ORDER BY type ASC, name ASC`,
            [userId]
        );

        return res.status(200).json({
            status: 'success',
            data: {
                categories
            }
        });

    } catch (error) {
        console.error('Get categories error:', error);

        return res.status(500).json({
            status: 'error',
            message: 'Internal server error.'
        });
    }
}

async function createCategory(req, res) {
    try {
        const userId = req.session.user.id;

        const { name, type, color } = req.body || {};

        // Validate required fields
        if (!name || !type) {
            return res.status(400).json({
                status: 'error',
                message: 'Category name and type are required.'
            });
        }

        // Validate category name
        if (typeof name !== 'string' || !name.trim()) {
            return res.status(400).json({
                status: 'error',
                message: 'Category name must be a valid string.'
            });
        }

        if (name.trim().length > 100) {
            return res.status(400).json({
                status: 'error',
                message: 'Category name must not exceed 100 characters.'
            });
        }

        // Validate category type
        if (!['income', 'expense'].includes(type)) {
            return res.status(400).json({
                status: 'error',
                message: 'Category type must be income or expense.'
            });
        }

        // Validate color
        const categoryColor = color ?? '#808080';

        if (
            typeof categoryColor !== 'string' ||
            !/^#[0-9A-Fa-f]{6}$/.test(categoryColor)
        ) {
            return res.status(400).json({
                status: 'error',
                message: 'Color must be a valid HEX color.'
            });
        }

        // Insert category into database
        const [result] = await db.execute(
            `INSERT INTO categories (user_id, name, type, color)
             VALUES (?, ?, ?, ?)`,
            [userId, name.trim(), type, categoryColor]
        );

        return res.status(201).json({
            status: 'success',
            message: 'Category created successfully.',
            data: {
                id: result.insertId,
                name: name.trim(),
                type,
                color: categoryColor
            }
        });

    } catch (error) {
        // Handle duplicate category
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                status: 'error',
                message: 'You already have a category with this name and type.'
            });
        }

        console.error('Create category error:', error);

        return res.status(500).json({
            status: 'error',
            message: 'Internal server error.'
        });
    }
}

async function updateCategory(req, res) {
    try {
        const userId = req.session.user.id;
        const categoryId = Number(req.params.id);

        const { name, type, color } = req.body || {};

        // Validate category ID
        if (!Number.isSafeInteger(categoryId) || categoryId <= 0) {
            return res.status(400).json({
                status: 'error',
                message: 'Invalid category ID.'
            });
        }

        // Validate required fields
        if (!name || !type) {
            return res.status(400).json({
                status: 'error',
                message: 'Category name and type are required.'
            });
        }

        if (
            typeof name !== 'string' ||
            !name.trim() ||
            name.trim().length > 100
        ) {
            return res.status(400).json({
                status: 'error',
                message: 'Category name must be between 1 and 100 characters.'
            });
        }

        if (!['income', 'expense'].includes(type)) {
            return res.status(400).json({
                status: 'error',
                message: 'Category type must be income or expense.'
            });
        }

        const categoryColor = color ?? '#808080';

        if (
            typeof categoryColor !== 'string' ||
            !/^#[0-9A-Fa-f]{6}$/.test(categoryColor)
        ) {
            return res.status(400).json({
                status: 'error',
                message: 'Color must be a valid HEX color.'
            });
        }

        // Check category ownership
        const [categories] = await db.execute(
            `SELECT id FROM categories
             WHERE id = ? AND user_id = ?`,
            [categoryId, userId]
        );

        if (categories.length === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'Category not found.'
            });
        }

        // Update category
        await db.execute(
            `UPDATE categories
             SET name = ?, type = ?, color = ?
             WHERE id = ? AND user_id = ?`,
            [name.trim(), type, categoryColor, categoryId, userId]
        );

        return res.status(200).json({
            status: 'success',
            message: 'Category updated successfully.',
            data: {
                id: categoryId,
                name: name.trim(),
                type,
                color: categoryColor
            }
        });

    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                status: 'error',
                message: 'You already have a category with this name and type.'
            });
        }

        if (error.code === 'ER_ROW_IS_REFERENCED_2') {
            return res.status(409).json({
                status: 'error',
                message: 'Cannot change category type because it is already used by transactions.'
            });
        }

        console.error('Update category error:', error);

        return res.status(500).json({
            status: 'error',
            message: 'Internal server error.'
        });
    }
}

async function deleteCategory(req, res) {
    try {
        const userId = req.session.user.id;
        const categoryId = Number(req.params.id);

        // Validate category ID
        if (!Number.isSafeInteger(categoryId) || categoryId <= 0) {
            return res.status(400).json({
                status: 'error',
                message: 'Invalid category ID.'
            });
        }

        // Check category ownership
        const [categories] = await db.execute(
            `SELECT id FROM categories
             WHERE id = ? AND user_id = ?`,
            [categoryId, userId]
        );

        if (categories.length === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'Category not found.'
            });
        }

        // Delete category
        await db.execute(
            `DELETE FROM categories
             WHERE id = ? AND user_id = ?`,
            [categoryId, userId]
        );

        return res.status(200).json({
            status: 'success',
            message: 'Category deleted successfully.'
        });

    } catch (error) {
        // Handle foreign key constraint
        if (error.code === 'ER_ROW_IS_REFERENCED_2') {
            return res.status(409).json({
                status: 'error',
                message: 'Cannot delete this category because it is being used by transactions or budgets.'
            });
        }

        console.error('Delete category error:', error);

        return res.status(500).json({
            status: 'error',
            message: 'Internal server error.'
        });
    }
}

module.exports = {
    getCategories,
    createCategory,
    updateCategory,
    deleteCategory
};
