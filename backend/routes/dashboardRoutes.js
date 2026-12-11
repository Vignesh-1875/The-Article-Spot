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
        const authorFilter = req.user.role === "ADMIN" ? {} : { author: req.user._id };
        const since = new Date();
        since.setUTCDate(since.getUTCDate() - 6);
        since.setUTCHours(0, 0, 0, 0);
        const [totalRead, totalSaved, totalPublished, totalWritten, totalInterests, recentHistory, recentBookmarks, activityHistory, topicStats] = await Promise.all([
            ReadingHistory.countDocuments({ user: req.user._id }),
            Bookmark.countDocuments({ user: req.user._id }),
            req.user.role === "READER"
                ? Article.countDocuments({ status: "APPROVED" })
                : Article.countDocuments({ ...authorFilter, status: "APPROVED" }),
            req.user.role === "ADMIN" ? Article.countDocuments() : Article.countDocuments({ author: req.user._id }),
            UserInterest.countDocuments({ user: req.user._id }),
            ReadingHistory.find({ user: req.user._id }).populate({ path: "article", match: { status: "APPROVED" }, populate: { path: "author", select: "name username avatar" } }).sort({ lastReadAt: -1 }).limit(5),
            Bookmark.find({ user: req.user._id }).populate({ path: "article", match: { status: "APPROVED" }, populate: { path: "author", select: "name username avatar" } }).sort({ createdAt: -1 }).limit(5),
            ReadingHistory.find({ user: req.user._id, lastReadAt: { $gte: since } }).select("lastReadAt"),
            Article.aggregate([
                { $match: { status: "APPROVED", category: { $exists: true, $ne: "" } } },
                { $group: { _id: "$category", views: { $sum: "$views" }, articles: { $sum: 1 } } },
                { $sort: { views: -1, articles: -1 } },
                { $limit: 5 }
            ])
        ]);
        const activity = Array.from({ length: 7 }, (_, index) => {
            const date = new Date(since);
            date.setUTCDate(since.getUTCDate() + index);
            const key = date.toISOString().slice(0, 10);
            return {
                date: key,
                label: new Intl.DateTimeFormat("en", { weekday: "short", timeZone: "UTC" }).format(date),
                reads: activityHistory.filter(item => item.lastReadAt.toISOString().slice(0, 10) === key).length
            };
        });
        return res.json({
            stats: { totalRead, totalSaved, totalPublished, totalWritten, totalInterests },
            activity,
            recentlyRead: recentHistory.filter(item => item.article),
            recentlySaved: recentBookmarks.filter(item => item.article),
            popularTopics: topicStats
        });
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
});

module.exports = router;
