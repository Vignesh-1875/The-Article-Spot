require("dotenv").config();

const express = require("express");
const cors = require("cors");
const connectDB = require("./db");
const authRoutes = require("./routes/authRoutes");
const articleRoutes = require("./routes/articleRoutes");
const categoryRoutes = require("./routes/categoryRoutes");
const publicArticleRoutes = require("./routes/publicArticleRoutes");
const bookmarkRoutes = require("./routes/bookmarkRoutes");
const readingHistoryRoutes = require("./routes/readingHistoryRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const userInterestRoutes = require("./routes/userInterestRoutes");
const recommendationRoutes = require("./routes/recommendationRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const commentRoutes = require("./routes/commentRoutes");
const Article = require("./models/Article");
const Notification = require("./models/Notification");
const User = require("./models/User");
const { seedCategories } = require("./models/seedCategories");

const app = express();

app.use(cors());
app.use(express.json({ limit: "5mb" }));

app.get("/", (req, res) => {
    res.json({ message: "The Article Spot API is running" });
});

app.use("/api/auth", authRoutes);
app.use("/api/articles", articleRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/published", publicArticleRoutes);
app.use("/api/bookmarks", bookmarkRoutes);
app.use("/api/history", readingHistoryRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/interests", userInterestRoutes);
app.use("/api/recommendations", recommendationRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/comments", commentRoutes);

async function publishScheduledArticles() {
    try {
        const due = await Article.find({ status: "SCHEDULED", publishAt: { $lte: new Date() } }).select("_id author title slug");
        if (!due.length) return;
        await Article.updateMany(
            { _id: { $in: due.map(article => article._id) } },
            { $set: { status: "APPROVED", publishedAt: new Date() } }
        );
        const authors = await User.find({ _id: { $in: due.map(article => article.author) } })
            .select("preferences.articleUpdates");
        const optedIn = new Set(authors.filter(user => user.preferences?.articleUpdates !== false).map(user => String(user._id)));
        const notifications = due.filter(article => optedIn.has(String(article.author))).map(article => ({
            user: article.author,
            type: "ARTICLE",
            title: "Your scheduled article is published",
            message: `"${article.title}" is now available in the article library.`,
            link: `/articles/${article.slug || article._id}`
        }));
        if (notifications.length) await Notification.insertMany(notifications);
    } catch (error) {
        console.error("Could not publish scheduled articles:", error.message);
    }
}

app.use((req, res) => {
    res.status(404).json({ message: "API endpoint not found" });
});

const PORT = process.env.PORT || 5000;

const startServer = async () => {
    if (!process.env.MONGO_URI) throw new Error("MONGO_URI is missing from .env");
    if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
        throw new Error("Set JWT_SECRET in .env to a random secret of at least 32 characters");
    }

    await connectDB();
    await seedCategories();
    await publishScheduledArticles();
    const scheduleTimer = setInterval(publishScheduledArticles, 60_000);
    scheduleTimer.unref();
    app.listen(PORT, "0.0.0.0", () => {
        console.log(`Server running at http://localhost:${PORT}`);
    });
};

startServer().catch((error) => {
    console.error("Server startup failed:", error.message);
    process.exit(1);
});
