const jwt = require('jsonwebtoken');

// Middleware to verify JWT token
const authMiddleware = (req, res, next) => {
    try {
        // Get token from header
        const token = req.header('Authorization')?.replace('Bearer ', '');

        if (!token) {
            return res.status(401).json({ message: 'No authentication token provided' });
        }

        // Verify token
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.userId = decoded.userId;
        req.userRole = decoded.role;
        next();
    } catch (error) {
        res.status(401).json({ message: 'Invalid or expired token' });
    }
};

// Middleware to check if user is supervisor
const supervisorOnly = (req, res, next) => {
    if (req.userRole !== 'supervisor') {
        return res.status(403).json({ message: 'Access denied. Supervisor only.' });
    }
    next();
};

// Middleware to check if user is employee
const employeeOnly = (req, res, next) => {
    if (req.userRole !== 'employee') {
        return res.status(403).json({ message: 'Access denied. Employee only.' });
    }
    next();
};

module.exports = { authMiddleware, supervisorOnly, employeeOnly };
