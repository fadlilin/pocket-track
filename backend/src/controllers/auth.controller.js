const db = require('../config/database');
const bcrypt = require('bcrypt');

async function register(req, res) {
    try {
        const { name, email, password } = req.body || {};

        // Validate input
        if (!name || !email || !password) {
            return res.status(400).json({
                status: 'error',
                message: 'Name, email, and password are required.'
            });
        }

        if (typeof name !== 'string') {
            return res.status(400).json({
                status: 'error',
                message: 'Name must be a string.'
            });
        }

        if (typeof email !== 'string') {
            return res.status(400).json({
                status: 'error',
                message: 'Email must be a string.'
            });
        }

        if (typeof password !== 'string') {
            return res.status(400).json({
                status: 'error',
                message: 'Password must be a string.'
            });
        }

        if (name.trim().length < 2) {
            return res.status(400).json({
                status: 'error',
                message: 'Name must contain at least 2 characters.'
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailRegex.test(normalizedEmail)) {
            return res.status(400).json({
                status: 'error',
                message: 'Please enter a valid email address.'
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                status: 'error',
                message: 'Password must be at least 8 characters.'
            });
        }

        // Check existing email
        const [existingUsers] = await db.execute(
            'SELECT id FROM users WHERE email = ?',
            [normalizedEmail]
        );

        if (existingUsers.length > 0) {
            return res.status(409).json({
                status: 'error',
                message: 'Email is already registered.'
            });
        }

        // Hash password
        const passwordHash = await bcrypt.hash(password, 12);

        // Insert new user
        const [result] = await db.execute(
            `INSERT INTO users (name, email, password_hash)
             VALUES (?, ?, ?)`,
            [name.trim(), normalizedEmail, passwordHash]
        );

        return res.status(201).json({
            status: 'success',
            message: 'Account registered successfully.',
            data: {
                id: result.insertId,
                name: name.trim(),
                email: normalizedEmail
            }
        });

    } catch (error) {
        console.error('Register error:', error);

        return res.status(500).json({
            status: 'error',
            message: 'Internal server error.'
        });
    }
}

async function login(req, res) {
    try {
        const { email, password } = req.body || {};

        // Validate input
        if (!email || !password) {
            return res.status(400).json({
                status: 'error',
                message: 'Email and password are required.'
            });
        }

        if (typeof email !== 'string') {
            return res.status(400).json({
                status: 'error',
                message: 'Email must be a string.'
            });
        }

        if (typeof password !== 'string') {
            return res.status(400).json({
                status: 'error',
                message: 'Password must be a string.'
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        // Find user
        const [users] = await db.execute(
            `SELECT id, name, email, password_hash
             FROM users
             WHERE email = ?`,
            [normalizedEmail]
        );

        if (users.length === 0) {
            return res.status(401).json({
                status: 'error',
                message: 'Invalid email or password.'
            });
        }

        const user = users[0];

        // Compare password with stored hash
        const passwordMatch = await bcrypt.compare(
            password,
            user.password_hash
        );

        if (!passwordMatch) {
            return res.status(401).json({
                status: 'error',
                message: 'Invalid email or password.'
            });
        }

        // Regenerate session after successful authentication
        await new Promise((resolve, reject) => {
            req.session.regenerate((error) => {
                if (error) reject(error);
                else resolve();
            });
        });

        // Store user information in session
        req.session.user = {
            id: user.id,
            name: user.name,
            email: user.email
        };

        await new Promise((resolve, reject) => {
            req.session.save((error) => {
                if (error) reject(error);
                else resolve();
            });
        });

        return res.status(200).json({
            status: 'success',
            message: 'Login successful.',
            data: {
                id: user.id,
                name: user.name,
                email: user.email
            }
        });

    } catch (error) {
        console.error('Login error:', error);

        return res.status(500).json({
            status: 'error',
            message: 'Internal server error.'
        });
    }
}

async function logout(req, res) {
    try {
        if (!req.session || !req.session.user) {
            return res.status(401).json({
                status: 'error',
                message: 'You are not logged in.'
            });
        }

        req.session.destroy((error) => {
            if (error) {
                console.error('Logout error:', error);

                return res.status(500).json({
                    status: 'error',
                    message: 'Could not log out.'
                });
            }

            res.clearCookie('connect.sid', {
                path: '/'
            });

            return res.status(200).json({
                status: 'success',
                message: 'Logout successful.'
            });
        });

    } catch (error) {
        console.error('Logout error:', error);

        return res.status(500).json({
            status: 'error',
            message: 'Internal server error.'
        });
    }
}

function getMe(req, res) {
    return res.status(200).json({
        status: 'success',
        data: {
            user: req.session.user
        }
    });
}

module.exports = {
    register,
    login,
    logout,
    getMe
};
