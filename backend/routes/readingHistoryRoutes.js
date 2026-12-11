const express = require("express");
const mongoose = require("mongoose");
const Article = require("../models/Article");
const ReadingHistory = require("../models/ReadingHistory");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();
router.use(protect);

router.get("/", async (req, res) => {
    try {
        const history = await ReadingHistory.find({ user: req.user._id })
            .populate({ path: "article", match: { status: "APPROVED" }, populate: { path: "author", select: "name username avatar" } })
            .sort({ lastReadAt: -1 })
            .limit(100);
        return res.json(history.filter(item => item.article));
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
});

router.post("/", async (req, res) => {
    try {
        const { articleId } = req.body;
        if (!mongoose.isValidObjectId(articleId)) return res.status(400).json({ message: "Invalid article ID" });
        const article = await Article.findOne({ _id: articleId, status: "APPROVED" }).select("_id");
        if (!article) return res.status(404).json({ message: "Published article not found" });
        const progress = Math.min(100, Math.max(0, Number(req.body.progress) || 0));
        const readingSeconds = Math.min(86400, Math.max(0, Number(req.body.readingSeconds) || 0));
        const record = await ReadingHistory.findOneAndUpdate(
            { user: req.user._id, article: article._id },
            { $set: { progress, readingSeconds, lastReadAt: new Date() } },
            { upsert: true, new: true, setDefaultsOnInsert: true }
        ).populate({ path: "article", populate: { path: "author", select: "name username avatar" } });
        return res.json(record);
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
});

router.delete("/clear", async (req, res) => {
    try {
        await ReadingHistory.deleteMany({ user: req.user._id });
        return res.json({ message: "Reading history cleared" });
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
});

router.delete("/:id", async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid history ID" });
        const result = await ReadingHistory.deleteOne({ _id: req.params.id, user: req.user._id });
        if (!result.deletedCount) return res.status(404).json({ message: "History entry not found" });
        return res.json({ message: "History entry removed" });
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
});

module.exports = router;
