const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const User = require("../models/User");
const Article = require("../models/Article");
const Bookmark = require("../models/Bookmark");
const Comment = require("../models/Comment");
const Notification = require("../models/Notification");
const ReadingHistory = require("../models/ReadingHistory");
const UserInterest = require("../models/UserInterest");
const { protect, allowRoles } = require("../middleware/authMiddleware");
const { isImageReference } = require("../utils/articleUtils");

const router = express.Router();

const createToken = (userId) => jwt.sign(
    { userId },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "1d" }
);

// Public registration accepts reader and author roles; admins are assigned manually.
router.post("/register", async (req, res) => {
    try {
        const { name, email, password } = req.body;
        const role = String(req.body.role || "READER").toUpperCase();
        if (!name || !email || !password) {
            return res.status(400).json({ message: "Name, email and password are required" });
        }
        if (!["READER", "AUTHOR"].includes(role)) {
            return res.status(400).json({ message: "Choose Reader or Author for your account" });
        }
        if (password.length < 6) {
            return res.status(400).json({ message: "Password must be at least 6 characters" });
        }

        const normalizedEmail = email.trim().toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
            return res.status(400).json({ message: "Enter a valid email address" });
        }
        const existingUser = await User.findOne({ email: normalizedEmail });
        if (existingUser) {
            return res.status(409).json({ message: "Email is already registered" });
        }

        const hashedPassword = await bcrypt.hash(password, 12);
        const user = await User.create({
            name: name.trim(),
            email: normalizedEmail,
            password: hashedPassword,
            role
        });

        return res.status(201).json({
            message: "Registration successful",
            token: createToken(user._id),
            user: { id: user._id, name: user.name, email: user.email, role: user.role }
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ message: "Email is already registered" });
        }
        return res.status(500).json({ message: error.message });
    }
});

router.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({ message: "Email and password are required" });
        }

        const user = await User.findOne({ email: email.trim().toLowerCase() });
        if (!user || !(await bcrypt.compare(password, user.password))) {
            return res.status(401).json({ message: "Invalid email or password" });
        }

        return res.status(200).json({
            message: "Login successful",
            token: createToken(user._id),
            user: { id: user._id, name: user.name, email: user.email, role: user.role }
        });
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
});

// ADMIN only: list all users (passwords excluded).
router.get("/users", protect, allowRoles("ADMIN"), async (req, res) => {
    try {
        const users = await User.find().select("-password").sort({ createdAt: -1 });
        return res.json(users);
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
});

router.patch("/users/:id/role", protect, allowRoles("ADMIN"), async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid user ID" });
        const role = String(req.body.role || "").toUpperCase() === "CONTRIBUTOR"
            ? "AUTHOR"
            : String(req.body.role || "").toUpperCase();
        if (!["READER", "AUTHOR", "ADMIN"].includes(role)) {
            return res.status(400).json({ message: "Role must be READER, AUTHOR or ADMIN" });
        }
        const user = await User.findById(req.params.id).select("-password");
        if (!user) return res.status(404).json({ message: "User not found" });
        if (String(user._id) === String(req.user._id) && role !== "ADMIN") {
            return res.status(400).json({ message: "You cannot remove your own administrator role" });
        }
        if (user.role === "ADMIN" && role !== "ADMIN"
            && await User.countDocuments({ role: "ADMIN" }) <= 1) {
            return res.status(400).json({ message: "At least one administrator account must remain" });
        }
        user.role = role;
        await user.save();
        return res.json({ user: user.toJSON() });
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
});

router.delete("/users/:id", protect, allowRoles("ADMIN"), async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid user ID" });
        const user = await User.findById(req.params.id);
        if (!user) return res.status(404).json({ message: "User not found" });
        if (String(user._id) === String(req.user._id)) {
            return res.status(400).json({ message: "Use account settings to delete your own account" });
        }
        if (user.role === "ADMIN" && await User.countDocuments({ role: "ADMIN" }) <= 1) {
            return res.status(400).json({ message: "The last administrator account cannot be deleted" });
        }
        const articleIds = await Article.find({ author: user._id }).distinct("_id");
        await Promise.all([
            Comment.deleteMany({ $or: [{ author: user._id }, { article: { $in: articleIds } }] }),
            Bookmark.deleteMany({ user: user._id }),
            ReadingHistory.deleteMany({ user: user._id }),
            Notification.deleteMany({ user: user._id }),
            UserInterest.deleteMany({ user: user._id }),
            Article.deleteMany({ author: user._id })
        ]);
        await user.deleteOne();
        return res.json({ message: "User and associated content deleted" });
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
});

router.patch("/profile", protect, async (req, res) => {
    try {
        const user = await User.findById(req.user._id);
        const fields = ["name", "username", "email", "headline", "bio", "location", "website", "avatar"];
        for (const field of fields) {
            if (req.body[field] !== undefined) {
                if (typeof req.body[field] !== "string") {
                    return res.status(400).json({ message: `${field} must be text` });
                }
                user[field] = field === "username" && !req.body[field].trim()
                    ? undefined
                    : req.body[field].trim();
            }
        }
        if (req.body.name !== undefined && !user.name) {
            return res.status(400).json({ message: "Name is required" });
        }
        if (req.body.email !== undefined && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(user.email)) {
            return res.status(400).json({ message: "Enter a valid email address" });
        }
        if (req.body.username !== undefined && user.username && !/^[a-z0-9._-]{3,30}$/.test(user.username)) {
            return res.status(400).json({ message: "Username must be 3-30 characters using letters, numbers, dots, underscores or hyphens" });
        }
        if (req.body.avatar !== undefined && !isImageReference(user.avatar)) {
            return res.status(400).json({ message: "Profile image must be an HTTPS URL or a supported image under 2 MB" });
        }
        if (req.body.website !== undefined && user.website && !/^https?:\/\/[^\s]+$/i.test(user.website)) {
            return res.status(400).json({ message: "Website must start with http:// or https://" });
        }
        if (req.body.socialLinks !== undefined) {
            const links = req.body.socialLinks;
            if (!links || typeof links !== "object" || Array.isArray(links)) {
                return res.status(400).json({ message: "Social links must be an object" });
            }
            for (const key of ["github", "linkedin", "x"]) {
                const value = links[key] === undefined ? user.socialLinks[key] : String(links[key]).trim();
                if (value && !/^https?:\/\/[^\s]+$/i.test(value)) {
                    return res.status(400).json({ message: `${key} link must start with http:// or https://` });
                }
                user.socialLinks[key] = value || "";
            }
        }
        await user.save();
        return res.json({ message: "Profile updated", user: user.toJSON() });
    } catch (error) {
        if (error.code === 11000) return res.status(409).json({ message: "Email or username is already in use" });
        return res.status(400).json({ message: error.message });
    }
});

router.patch("/preferences", protect, async (req, res) => {
    try {
        const allowed = ["emailNotifications", "articleUpdates", "commentNotifications", "readingFontSize"];
        const user = await User.findById(req.user._id);
        for (const field of allowed) {
            if (req.body[field] === undefined) continue;
            if (field === "readingFontSize" && !["small", "medium", "large"].includes(req.body[field])) {
                return res.status(400).json({ message: "Reading font size must be small, medium or large" });
            }
            if (field !== "readingFontSize" && typeof req.body[field] !== "boolean") {
                return res.status(400).json({ message: `${field} must be true or false` });
            }
            user.preferences[field] = req.body[field];
        }
        await user.save();
        return res.json({ preferences: user.preferences });
    } catch (error) {
        return res.status(400).json({ message: error.message });
    }
});

router.post("/change-password", protect, async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;
        if (!currentPassword || !newPassword || newPassword.length < 8) {
            return res.status(400).json({ message: "Provide your current password and a new password with at least 8 characters" });
        }
        const user = await User.findById(req.user._id);
        if (!(await bcrypt.compare(currentPassword, user.password))) {
            return res.status(400).json({ message: "Current password is incorrect" });
        }
        user.password = await bcrypt.hash(newPassword, 12);
        await user.save();
        return res.json({ message: "Password updated" });
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
});

router.delete("/account", protect, async (req, res) => {
    try {
        const { password } = req.body;
        const user = await User.findById(req.user._id);
        if (user.role === "ADMIN" && await User.countDocuments({ role: "ADMIN" }) <= 1) {
            return res.status(400).json({ message: "The last administrator account cannot be deleted" });
        }
        if (!password || !(await bcrypt.compare(password, user.password))) {
            return res.status(400).json({ message: "Enter your current password to delete this account" });
        }
        const articleIds = await Article.find({ author: user._id }).distinct("_id");
        await Promise.all([
            Comment.deleteMany({ $or: [{ author: user._id }, { article: { $in: articleIds } }] }),
            Article.deleteMany({ author: user._id }),
            Bookmark.deleteMany({ user: user._id }),
            ReadingHistory.deleteMany({ user: user._id }),
            Notification.deleteMany({ user: user._id }),
            UserInterest.deleteMany({ user: user._id })
        ]);
        await user.deleteOne();
        return res.json({ message: "Account and associated content deleted" });
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
});

router.get("/me", protect, (req, res) => {
    res.json({ user: req.user.toJSON() });
});

module.exports = router;
