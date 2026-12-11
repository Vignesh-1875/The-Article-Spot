const express = require("express");
const mongoose = require("mongoose");
const Article = require("../models/Article");
const Comment = require("../models/Comment");
const Notification = require("../models/Notification");
const User = require("../models/User");
const { protect, allowRoles } = require("../middleware/authMiddleware");

const router = express.Router();
router.use(protect);

router.post("/", async (req, res) => {
    try {
        const { articleId } = req.body;
        const content = typeof req.body.content === "string" ? req.body.content.trim() : "";
        if (!mongoose.isValidObjectId(articleId)) return res.status(400).json({ message: "Invalid article ID" });
        if (!content || content.length > 2000) return res.status(400).json({ message: "Comment must be between 1 and 2,000 characters" });
        const article = await Article.findOne({ _id: articleId, status: "APPROVED" });
        if (!article) return res.status(404).json({ message: "Published article not found" });
        const comment = await Comment.create({ article: article._id, author: req.user._id, content });
        await comment.populate("author", "name username avatar");
        const articleOwner = await User.findById(article.author).select("preferences.commentNotifications");
        if (articleOwner?.preferences?.commentNotifications !== false && String(article.author) !== String(req.user._id)) {
            await Notification.create({
                user: article.author,
                type: "COMMENT",
                title: "New comment on your article",
                message: `${req.user.name} commented on "${article.title}".`,
                link: `/articles/${article.slug || article._id}`
            });
        }
        return res.status(201).json(comment);
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
});

router.get("/pending", allowRoles("ADMIN"), async (req, res) => {
    try {
        const comments = await Comment.find({ status: "PENDING" }).populate("author", "name").populate("article", "title").sort({ createdAt: 1 });
        return res.json(comments);
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
});

router.patch("/:id/approve", allowRoles("ADMIN"), async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid comment ID" });
        const comment = await Comment.findByIdAndUpdate(req.params.id, { $set: { status: "APPROVED" } }, { new: true, runValidators: true });
        if (!comment) return res.status(404).json({ message: "Comment not found" });
        return res.json(comment);
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
});

router.delete("/:id", allowRoles("ADMIN"), async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid comment ID" });
        const result = await Comment.deleteOne({ _id: req.params.id });
        if (!result.deletedCount) return res.status(404).json({ message: "Comment not found" });
        return res.json({ message: "Comment deleted" });
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
});

module.exports = router;
