const jwt = require('jsonwebtoken');
const User = require('../models/User');

const protect = async (req, res, next) => {
    let token;

    // Check for token in headers
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        try {
            token = req.headers.authorization.split(' ')[1];
            
            // Verify token
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            
            // Get user from token
            req.user = await User.findById(decoded.id).select('-password');
            
            if (!req.user) {
                return res.status(401).json({ message: 'المستخدم غير موجود' });
            }
            
            next();
        } catch (error) {
            console.error('Auth error:', error);
            
            if (error.name === 'JsonWebTokenError') {
                return res.status(401).json({ message: 'توكن غير صالح' });
            }
            if (error.name === 'TokenExpiredError') {
                return res.status(401).json({ message: 'انتهت صلاحية التوكن' });
            }
            
            return res.status(401).json({ message: 'غير مصرح' });
        }
    }

    if (!token) {
        return res.status(401).json({ message: 'غير مصرح، لا يوجد توكن' });
    }
};

// Admin middleware
const admin = (req, res, next) => {
    if (req.user && req.user.role === 'admin') {
        next();
    } else {
        res.status(403).json({ message: 'غير مصرح، تحتاج صلاحيات مدير' });
    }
};

module.exports = { protect, admin };