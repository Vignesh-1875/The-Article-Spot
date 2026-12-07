require("dotenv").config();

const express = require("express");
const cors = require("cors");
const connectDB = require("./db");
const authRoutes = require("./routes/authRoutes");
const articleRoutes = require("./routes/articleRoutes");
const Article = require("./models/Article");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
    res.json({ message: "Internal Knowledge Base API is running" });
});

app.use("/api/auth", authRoutes);
app.use("/api/articles", articleRoutes);

// Public listing: only APPROVED articles can ever be returned.
app.get("/api/published", async (req, res) => {
    try {
        const articles = await Article.find({ status: "APPROVED" })
            .populate("author", "name")
            .sort({ reviewedAt: -1 });
        return res.json(articles);
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
});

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
    app.listen(PORT, () => {
        console.log(`Server running at http://localhost:${PORT}`);
    });
};

startServer().catch((error) => {
    console.error("Server startup failed:", error.message);
    process.exit(1);
});
