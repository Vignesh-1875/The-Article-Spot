const express = require("express");
const mongoose = require("mongoose");
const Article = require("../models/Article");
const { protect, allowRoles } = require("../middleware/authMiddleware");

const router = express.Router();

// All article endpoints require a valid JWT.
router.use(protect);

// Contributor creates an article. It is always PENDING initially.
router.post("/", allowRoles("CONTRIBUTOR"), async (req, res) => {
    try {
        const { title, content } = req.body;
        if (!title || !content) {
            return res.status(400).json({ message: "Title and content are required" });
        }

        const article = await Article.create({
            title: title.trim(),
            content: content.trim(),
            author: req.user._id,
            status: "PENDING"
        });
        return res.status(201).json({ message: "Article submitted for approval", article });
    } catch (error) {
        return res.status(400).json({ message: error.message });
    }
});

// Contributor sees only their own submissions and statuses.
router.get("/my", allowRoles("CONTRIBUTOR"), async (req, res) => {
    try {
        const articles = await Article.find({ author: req.user._id }).sort({ createdAt: -1 });
        return res.json(articles);
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
});

// Admin sees articles waiting for review.
router.get("/pending", allowRoles("ADMIN"), async (req, res) => {
    try {
        const articles = await Article.find({ status: "PENDING" })
            .populate("author", "name email")
            .sort({ createdAt: 1 });
        return res.json(articles);
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
});

// Admin approves a pending article.
router.patch("/:id/approve", allowRoles("ADMIN"), async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({ message: "Invalid article ID" });
        }
        const article = await Article.findOneAndUpdate(
            { _id: req.params.id, status: "PENDING" },
            { $set: { status: "APPROVED", reviewedBy: req.user._id, reviewedAt: new Date(), rejectionReason: "" } },
            { new: true, runValidators: true }
        );
        if (!article) {
            return res.status(404).json({ message: "Pending article not found" });
        }
        return res.json({ message: "Article approved and published", article });
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
});

// Admin rejects a pending article.
router.patch("/:id/reject", allowRoles("ADMIN"), async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({ message: "Invalid article ID" });
        }
        const reason = typeof req.body.reason === "string" ? req.body.reason.trim() : "";
        const article = await Article.findOneAndUpdate(
            { _id: req.params.id, status: "PENDING" },
            { $set: { status: "REJECTED", reviewedBy: req.user._id, reviewedAt: new Date(), rejectionReason: reason } },
            { new: true, runValidators: true }
        );
        if (!article) {
            return res.status(404).json({ message: "Pending article not found" });
        }
        return res.json({ message: "Article rejected", article });
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
});

module.exports = router;
