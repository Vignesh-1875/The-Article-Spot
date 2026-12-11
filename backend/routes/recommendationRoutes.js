const express = require("express");
const Article = require("../models/Article");
const Bookmark = require("../models/Bookmark");
const ReadingHistory = require("../models/ReadingHistory");
const UserInterest = require("../models/UserInterest");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();
router.use(protect);

router.get("/", async (req, res) => {
    try {
        const limit = Math.min(20, Math.max(1, Number.parseInt(req.query.limit, 10) || 8));
        const [interests, history, bookmarks, savedIds] = await Promise.all([
            UserInterest.find({ user: req.user._id }).distinct("category"),
            ReadingHistory.find({ user: req.user._id }).populate({ path: "article", select: "category title" }).sort({ lastReadAt: -1 }).limit(50),
            Bookmark.find({ user: req.user._id }).populate({ path: "article", select: "category title" }).limit(50),
            Bookmark.find({ user: req.user._id }).distinct("article")
        ]);
        const readIds = history.map(item => item.article?._id).filter(Boolean);
        const seen = new Set([...readIds.map(String), ...savedIds.map(String)]);
        const readCategories = history.map(item => item.article?.category).filter(Boolean);
        const savedCategories = bookmarks.map(item => item.article?.category).filter(Boolean);
        const candidates = await Article.find({
            status: "APPROVED",
            _id: { $nin: [...seen] }
        }).populate("author", "name username avatar").sort({ publishedAt: -1 }).limit(150);
        const now = Date.now();
        const scored = candidates.map(article => {
            let score = 0;
            const reasons = [];
            if (interests.includes(article.category)) {
                score += 6;
                reasons.push("Matches your interests");
            }
            if (readCategories.includes(article.category)) {
                score += 3;
                reasons.push("Because you read similar articles");
            }
            if (savedCategories.includes(article.category)) {
                score += 4;
                reasons.push("Similar to an article you saved");
            }
            score += Math.log10(article.views + 1);
            const daysOld = Math.max(0, (now - new Date(article.publishedAt || article.createdAt).getTime()) / 86400000);
            score += Math.max(0, 7 - daysOld) / 7;
            return { article, score, reason: reasons[0] || "Popular with readers" };
        }).sort((a, b) => b.score - a.score || new Date(b.article.publishedAt || b.article.createdAt) - new Date(a.article.publishedAt || a.article.createdAt));

        const trending = [...candidates].sort((a, b) => b.views - a.views || new Date(b.publishedAt || b.createdAt) - new Date(a.publishedAt || a.createdAt)).slice(0, limit);
        const recent = [...candidates].sort((a, b) => new Date(b.publishedAt || b.createdAt) - new Date(a.publishedAt || a.createdAt)).slice(0, limit);
        const becauseYouRead = scored.filter(item => readCategories.includes(item.article.category)).slice(0, limit).map(item => item.article);
        const popularInInterests = [...candidates]
            .filter(article => interests.includes(article.category))
            .sort((a, b) => b.views - a.views || new Date(b.publishedAt || b.createdAt) - new Date(a.publishedAt || a.createdAt))
            .slice(0, limit);
        return res.json({
            recommended: scored.slice(0, limit).map(item => ({ ...item.article.toJSON(), recommendationReason: item.reason })),
            trending,
            recentlyPublished: recent,
            becauseYouRead,
            popularInInterests,
            interests
        });
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
});

module.exports = router;
