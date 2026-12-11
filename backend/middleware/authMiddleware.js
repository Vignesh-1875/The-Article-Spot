const jwt = require("jsonwebtoken");
const User = require("../models/User");

const protect = async (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({ message: "Authentication token is required" });
    }

    let decoded;
    try {
        decoded = jwt.verify(authHeader.slice(7), process.env.JWT_SECRET);
    } catch (error) {
        return res.status(401).json({ message: "Invalid or expired token" });
    }

    const user = await User.findById(decoded.userId).select("-password");
    if (!user) return res.status(401).json({ message: "User account no longer exists" });
    req.user = user;
    return next();
};

const allowRoles = (...roles) => (req, res, next) => {
    const role = req.user?.role === "CONTRIBUTOR" ? "AUTHOR" : req.user?.role;
    if (!role || !roles.includes(role) && !roles.includes(req.user.role)) {
        return res.status(403).json({ message: "You do not have permission to perform this action" });
    }
    return next();
};

module.exports = { protect, allowRoles };
