const express = require("express");
const mongoose = require("mongoose");
const Article = require("../models/Article");
const Bookmark = require("../models/Bookmark");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();
router.use(protect);

router.get("/", async (req, res) => {
    try {
        const bookmarks = await Bookmark.find({ user: req.user._id })
            .populate({ path: "article", match: { status: "APPROVED" }, populate: { path: "author", select: "name username avatar" } })
            .sort({ createdAt: -1 });
        return res.json(bookmarks.filter(item => item.article));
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
        const collection = typeof req.body.collection === "string" ? req.body.collection.trim().slice(0, 50) : "Saved";
        const bookmark = await Bookmark.findOneAndUpdate(
            { user: req.user._id, article: article._id },
            { $set: { collection: collection || "Saved" } },
            { upsert: true, new: true, setDefaultsOnInsert: true }
        ).populate({ path: "article", populate: { path: "author", select: "name username avatar" } });
        return res.status(201).json(bookmark);
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
});

router.patch("/:id", async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid bookmark ID" });
        const collection = typeof req.body.collection === "string" ? req.body.collection.trim().slice(0, 50) : "";
        if (!collection) return res.status(400).json({ message: "Collection name is required" });
        const bookmark = await Bookmark.findOneAndUpdate(
            { _id: req.params.id, user: req.user._id },
            { $set: { collection } },
            { new: true, runValidators: true }
        );
        if (!bookmark) return res.status(404).json({ message: "Bookmark not found" });
        return res.json(bookmark);
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
});

router.delete("/:idOrArticle", async (req, res) => {
    try {
        const id = req.params.idOrArticle;
        const filter = mongoose.isValidObjectId(id)
            ? { user: req.user._id, $or: [{ _id: id }, { article: id }] }
            : { user: req.user._id, article: id };
        const result = await Bookmark.deleteOne(filter);
        if (!result.deletedCount) return res.status(404).json({ message: "Bookmark not found" });
        return res.json({ message: "Bookmark removed" });
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
});

module.exports = router;
