const express = require("express");
const mongoose = require("mongoose");
const Category = require("../models/Category");
const Article = require("../models/Article");
const UserInterest = require("../models/UserInterest");
const { protect, allowRoles } = require("../middleware/authMiddleware");
const { slugify } = require("../utils/articleUtils");

const router = express.Router();

router.get("/", async (req, res) => {
    try {
        const categories = await Category.find().sort({ name: 1 });
        return res.json(categories);
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
});

router.post("/", protect, allowRoles("ADMIN"), async (req, res) => {
    try {
        const name = typeof req.body.name === "string" ? req.body.name.trim() : "";
        if (!name || name.length > 60) return res.status(400).json({ message: "Category name is required and must be 60 characters or fewer" });
        const category = await Category.create({
            name,
            slug: slugify(name),
            description: typeof req.body.description === "string" ? req.body.description.trim().slice(0, 240) : ""
        });
        return res.status(201).json(category);
    } catch (error) {
        if (error.code === 11000) return res.status(409).json({ message: "That category already exists" });
        return res.status(400).json({ message: error.message });
    }
});

router.patch("/:id", protect, allowRoles("ADMIN"), async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid category ID" });
        const category = await Category.findById(req.params.id);
        if (!category) return res.status(404).json({ message: "Category not found" });
        const oldSlug = category.slug;
        if (typeof req.body.name === "string") {
            const name = req.body.name.trim();
            if (!name || name.length > 60) return res.status(400).json({ message: "Category name must be 1-60 characters" });
            category.name = name;
            category.slug = slugify(name);
        }
        if (typeof req.body.description === "string") category.description = req.body.description.trim().slice(0, 240);
        await category.save();
        if (oldSlug !== category.slug) {
            const usersWithNewInterest = await UserInterest.find({ category: category.slug }).distinct("user");
            await Promise.all([
                Article.updateMany({ category: oldSlug }, { $set: { category: category.slug } }),
                UserInterest.updateMany(
                    { category: oldSlug, user: { $nin: usersWithNewInterest } },
                    { $set: { category: category.slug } }
                ),
                UserInterest.deleteMany({ category: oldSlug, user: { $in: usersWithNewInterest } })
            ]);
        }
        return res.json(category);
    } catch (error) {
        if (error.code === 11000) return res.status(409).json({ message: "That category already exists" });
        return res.status(400).json({ message: error.message });
    }
});

router.delete("/:id", protect, allowRoles("ADMIN"), async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid category ID" });
        const category = await Category.findById(req.params.id);
        if (!category) return res.status(404).json({ message: "Category not found" });
        if (await Article.exists({ category: category.slug })) {
            return res.status(409).json({ message: "Move or delete articles in this category before removing it" });
        }
        await Promise.all([
            category.deleteOne(),
            UserInterest.deleteMany({ category: category.slug })
        ]);
        return res.json({ message: "Category deleted" });
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
});

module.exports = router;
