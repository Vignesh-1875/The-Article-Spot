const express = require("express");
const mongoose = require("mongoose");
const Notification = require("../models/Notification");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();
router.use(protect);

router.get("/", async (req, res) => {
    try {
        const notifications = await Notification.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(100);
        const unread = await Notification.countDocuments({ user: req.user._id, readAt: null });
        return res.json({ notifications, unread });
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
});

router.patch("/read-all", async (req, res) => {
    try {
        await Notification.updateMany({ user: req.user._id, readAt: null }, { $set: { readAt: new Date() } });
        return res.json({ message: "All notifications marked as read" });
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
});

router.patch("/:id/read", async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid notification ID" });
        const notification = await Notification.findOneAndUpdate(
            { _id: req.params.id, user: req.user._id },
            { $set: { readAt: new Date() } },
            { new: true }
        );
        if (!notification) return res.status(404).json({ message: "Notification not found" });
        return res.json(notification);
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
});

router.delete("/:id", async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid notification ID" });
        const result = await Notification.deleteOne({ _id: req.params.id, user: req.user._id });
        if (!result.deletedCount) return res.status(404).json({ message: "Notification not found" });
        return res.json({ message: "Notification deleted" });
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
});

module.exports = router;
