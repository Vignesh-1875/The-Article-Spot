const express = require("express");
const Category = require("../models/Category");
const UserInterest = require("../models/UserInterest");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();
router.use(protect);

router.get("/", async (req, res) => {
    try {
        const interests = await UserInterest.find({ user: req.user._id }).sort({ category: 1 });
        return res.json(interests.map(item => item.category));
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
});

router.put("/", async (req, res) => {
    try {
        if (!Array.isArray(req.body.categories) || req.body.categories.length > 10) {
            return res.status(400).json({ message: "Choose up to 10 technology interests" });
        }
        const requested = [...new Set(req.body.categories.map(value => String(value).trim().toLowerCase()))];
        const categories = await Category.find({ slug: { $in: requested } }).select("slug");
        if (categories.length !== requested.length) return res.status(400).json({ message: "One or more selected categories are invalid" });
        await UserInterest.deleteMany({ user: req.user._id });
        if (requested.length) {
            await UserInterest.insertMany(requested.map(category => ({ user: req.user._id, category })));
        }
        return res.json({ categories: requested });
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
});

module.exports = router;
