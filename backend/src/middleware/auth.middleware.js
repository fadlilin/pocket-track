function authenticate(req, res, next) {
    // Check whether the user has an active session
    if (!req.session || !req.session.user) {
        return res.status(401).json({
            status: 'error',
            message: 'Authentication required. Please log in.'
        });
    }

    // User is authenticated, continue to the next handler
    next();
}

module.exports = authenticate;
