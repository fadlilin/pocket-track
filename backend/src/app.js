const express = require('express');
const helmet = require('helmet');

const app = express();

// Middleware
app.use(helmet());
app.use(express.json());

// Health check route
app.get('/api/health', (req, res) => {
    res.status(200).json({
        status: 'success',
        message: 'PocketTrack API is running!'
    });
});

module.exports = app;
