const express = require("express");
const mongoose = require("mongoose");
const Article = require("../models/Article");
const Category = require("../models/Category");
const Comment = require("../models/Comment");

const router = express.Router();

function escapeRegex(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function articleLookup(value) {
    return mongoose.isValidObjectId(value) ? { _id: value } : { slug: value };
}

router.get("/", async (req, res) => {
    try {
        const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
        const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 12));
        const filter = { status: "APPROVED" };
        if (req.query.category && req.query.category !== "ALL") filter.category = String(req.query.category).toLowerCase();
        if (req.query.q) {
            const query = escapeRegex(String(req.query.q).trim().slice(0, 100));
            filter.$or = [
                { title: { $regex: query, $options: "i" } },
                { description: { $regex: query, $options: "i" } },
                { content: { $regex: query, $options: "i" } },
                { tags: { $regex: query, $options: "i" } }
            ];
        }
        const sort = req.query.sort === "popular"
            ? { views: -1, publishedAt: -1 }
            : req.query.sort === "oldest"
                ? { publishedAt: 1 }
                : { publishedAt: -1, reviewedAt: -1 };
        const [articles, total] = await Promise.all([
            Article.find(filter).populate("author", "name username avatar").sort(sort).skip((page - 1) * limit).limit(limit),
            Article.countDocuments(filter)
        ]);
        return res.json({ articles, total, page, pages: Math.ceil(total / limit) });
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
});

router.get("/categories", async (req, res) => {
    try {
        const categories = await Category.find().sort({ name: 1 });
        return res.json(categories);
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
});

router.get("/:idOrSlug/comments", async (req, res) => {
    try {
        const article = await Article.findOne({ ...articleLookup(req.params.idOrSlug), status: "APPROVED" }).select("_id");
        if (!article) return res.status(404).json({ message: "Article not found" });
        const comments = await Comment.find({ article: article._id, status: "APPROVED" })
            .populate("author", "name username avatar")
            .sort({ createdAt: -1 });
        return res.json(comments);
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
});

router.get("/:idOrSlug", async (req, res) => {
    try {
        const article = await Article.findOneAndUpdate(
            { ...articleLookup(req.params.idOrSlug), status: "APPROVED" },
            { $inc: { views: 1 } },
            { new: true }
        ).populate("author", "name username avatar");
        if (!article) return res.status(404).json({ message: "Article not found" });
        return res.json(article);
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
});

module.exports = router;
