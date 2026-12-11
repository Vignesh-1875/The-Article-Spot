const express = require("express");
const mongoose = require("mongoose");
const Article = require("../models/Article");
const Category = require("../models/Category");
const Bookmark = require("../models/Bookmark");
const Comment = require("../models/Comment");
const Notification = require("../models/Notification");
const ReadingHistory = require("../models/ReadingHistory");
const User = require("../models/User");
const { protect, allowRoles } = require("../middleware/authMiddleware");
const { isImageReference, normalizeTags, uniqueSlug } = require("../utils/articleUtils");

const router = express.Router();
router.use(protect);

function ownerFilter(user) {
    return user.role === "ADMIN" ? {} : { author: user._id };
}

function ownsArticle(article, user) {
    return user.role === "ADMIN" || String(article.author) === String(user._id);
}

async function validateCategory(category) {
    const slug = String(category || "software-and-technology-news").trim().toLowerCase();
    const found = await Category.findOne({ slug });
    return found ? slug : null;
}

function prepareArticleFields(body, current = {}) {
    return {
        title: typeof body.title === "string" ? body.title.trim() : current.title,
        subtitle: typeof body.subtitle === "string" ? body.subtitle.trim() : current.subtitle,
        description: typeof body.description === "string" ? body.description.trim() : current.description,
        content: typeof body.content === "string" ? body.content.trim() : current.content,
        tags: body.tags !== undefined ? normalizeTags(body.tags) : current.tags,
        coverImage: typeof body.coverImage === "string" ? body.coverImage : current.coverImage,
        featured: typeof body.featured === "boolean" ? body.featured : current.featured,
        seoTitle: typeof body.seoTitle === "string" ? body.seoTitle.trim() : current.seoTitle,
        seoDescription: typeof body.seoDescription === "string" ? body.seoDescription.trim() : current.seoDescription
    };
}

function isValidStatus(status) {
    return ["DRAFT", "PENDING", "APPROVED", "SCHEDULED"].includes(status);
}

router.get("/manage", allowRoles("AUTHOR", "CONTRIBUTOR", "ADMIN"), async (req, res) => {
    try {
        const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
        const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 10));
        const query = { ...ownerFilter(req.user) };
        if (req.query.status && req.query.status !== "ALL") query.status = String(req.query.status).toUpperCase();
        if (req.query.category && req.query.category !== "ALL") query.category = String(req.query.category).toLowerCase();
        if (req.query.q) {
            const search = String(req.query.q).trim().slice(0, 100);
            query.$or = [
                { title: { $regex: search, $options: "i" } },
                { description: { $regex: search, $options: "i" } },
                { tags: { $regex: search, $options: "i" } }
            ];
        }
        const sort = req.query.sort === "oldest" ? { createdAt: 1 } : { updatedAt: -1 };
        const [articles, total] = await Promise.all([
            Article.find(query).populate("author", "name username").sort(sort).skip((page - 1) * limit).limit(limit),
            Article.countDocuments(query)
        ]);
        return res.json({ articles, total, page, pages: Math.ceil(total / limit) });
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
});

router.get("/pending", allowRoles("ADMIN"), async (req, res) => {
    try {
        const articles = await Article.find({ status: "PENDING" })
            .populate("author", "name email username")
            .sort({ createdAt: 1 });
        return res.json(articles);
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
});

router.get("/my", allowRoles("AUTHOR", "CONTRIBUTOR", "ADMIN"), async (req, res) => {
    try {
        const articles = await Article.find(ownerFilter(req.user)).sort({ updatedAt: -1 });
        return res.json(articles);
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
});

router.post("/", allowRoles("AUTHOR", "CONTRIBUTOR", "ADMIN"), async (req, res) => {
    try {
        const fields = prepareArticleFields(req.body);
        const status = String(req.body.status || "PENDING").toUpperCase();
        if (!isValidStatus(status)) return res.status(400).json({ message: "Invalid article status" });
        if (status !== "DRAFT" && (!fields.title || !fields.content)) {
            return res.status(400).json({ message: "Title and article content are required to submit or publish" });
        }
        if (fields.title.length > 200) return res.status(400).json({ message: "Title must be 200 characters or fewer" });
        if (!isImageReference(fields.coverImage)) return res.status(400).json({ message: "Cover image must be an HTTPS URL or a supported image under 2 MB" });

        const category = await validateCategory(req.body.category);
        if (!category) return res.status(400).json({ message: "Choose a valid article category" });

        const article = new Article({
            ...fields,
            category,
            author: req.user._id,
            status,
            slug: fields.title ? await uniqueSlug(fields.title) : undefined,
            publishAt: status === "SCHEDULED" ? new Date(req.body.publishAt) : null,
            publishedAt: status === "APPROVED" ? new Date() : null
        });
        if (status === "SCHEDULED" && (!req.body.publishAt || article.publishAt <= new Date())) {
            return res.status(400).json({ message: "Choose a publication time in the future" });
        }
        await article.save();
        return res.status(201).json({ message: "Article saved", article });
    } catch (error) {
        return res.status(400).json({ message: error.message });
    }
});

router.get("/:id/edit", allowRoles("AUTHOR", "CONTRIBUTOR", "ADMIN"), async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid article ID" });
        const article = await Article.findById(req.params.id);
        if (!article) return res.status(404).json({ message: "Article not found" });
        if (!ownsArticle(article, req.user)) return res.status(403).json({ message: "You can only edit your own articles" });
        return res.json(article);
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
});

router.put("/:id", allowRoles("AUTHOR", "CONTRIBUTOR", "ADMIN"), async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid article ID" });
        const article = await Article.findById(req.params.id);
        if (!article) return res.status(404).json({ message: "Article not found" });
        if (!ownsArticle(article, req.user)) return res.status(403).json({ message: "You can only edit your own articles" });

        const fields = prepareArticleFields(req.body, article);
        if (fields.title.length > 200) return res.status(400).json({ message: "Title must be 200 characters or fewer" });
        if (!isImageReference(fields.coverImage)) return res.status(400).json({ message: "Cover image must be an HTTPS URL or a supported image under 2 MB" });
        if (req.body.category !== undefined) {
            const category = await validateCategory(req.body.category);
            if (!category) return res.status(400).json({ message: "Choose a valid article category" });
            article.category = category;
        }
        if (fields.title !== article.title) article.slug = await uniqueSlug(fields.title, article._id);
        Object.assign(article, fields);

        if (req.body.status !== undefined) {
            const status = String(req.body.status).toUpperCase();
            if (!isValidStatus(status)) return res.status(400).json({ message: "Invalid article status" });
            if (status !== "DRAFT" && (!article.title || !article.content)) {
                return res.status(400).json({ message: "Title and article content are required to submit or publish" });
            }
            article.status = status;
            if (status === "APPROVED") article.publishedAt = article.publishedAt || new Date();
            if (status !== "SCHEDULED") article.publishAt = null;
            if (status === "SCHEDULED") {
                const publishAt = new Date(req.body.publishAt);
                if (!req.body.publishAt || Number.isNaN(publishAt.getTime()) || publishAt <= new Date()) {
                    return res.status(400).json({ message: "Choose a publication time in the future" });
                }
                article.publishAt = publishAt;
            }
        }
        await article.save();
        return res.json({ message: "Article updated", article });
    } catch (error) {
        return res.status(400).json({ message: error.message });
    }
});

router.post("/:id/duplicate", allowRoles("AUTHOR", "CONTRIBUTOR", "ADMIN"), async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid article ID" });
        const source = await Article.findById(req.params.id);
        if (!source) return res.status(404).json({ message: "Article not found" });
        if (!ownsArticle(source, req.user)) return res.status(403).json({ message: "You can only duplicate your own articles" });
        const copy = await Article.create({
            title: source.title ? `${source.title} (copy)`.slice(0, 200) : "",
            subtitle: source.subtitle,
            description: source.description,
            content: source.content,
            author: req.user._id,
            category: source.category,
            tags: source.tags,
            coverImage: source.coverImage,
            featured: false,
            seoTitle: source.seoTitle,
            seoDescription: source.seoDescription,
            status: "DRAFT",
            slug: source.title ? await uniqueSlug(`${source.title}-copy`) : undefined
        });
        return res.status(201).json({ message: "Draft copy created", article: copy });
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
});

router.patch("/:id/status", allowRoles("AUTHOR", "CONTRIBUTOR", "ADMIN"), async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid article ID" });
        const article = await Article.findById(req.params.id);
        if (!article) return res.status(404).json({ message: "Article not found" });
        if (!ownsArticle(article, req.user)) return res.status(403).json({ message: "You can only manage your own articles" });
        const status = String(req.body.status || "").toUpperCase();
        if (!isValidStatus(status)) return res.status(400).json({ message: "Invalid article status" });
        if (status !== "DRAFT" && (!article.title || !article.content)) {
            return res.status(400).json({ message: "Title and article content are required to submit or publish" });
        }
        if (status === "SCHEDULED") {
            const publishAt = new Date(req.body.publishAt);
            if (!req.body.publishAt || Number.isNaN(publishAt.getTime()) || publishAt <= new Date()) {
                return res.status(400).json({ message: "Choose a publication time in the future" });
            }
            article.publishAt = publishAt;
        } else {
            article.publishAt = null;
        }
        article.status = status;
        if (status === "APPROVED") article.publishedAt = article.publishedAt || new Date();
        await article.save();
        return res.json({ message: "Article status updated", article });
    } catch (error) {
        return res.status(400).json({ message: error.message });
    }
});

router.delete("/:id", allowRoles("AUTHOR", "CONTRIBUTOR", "ADMIN"), async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid article ID" });
        const article = await Article.findById(req.params.id);
        if (!article) return res.status(404).json({ message: "Article not found" });
        if (!ownsArticle(article, req.user)) return res.status(403).json({ message: "You can only delete your own articles" });
        await Promise.all([
            Bookmark.deleteMany({ article: article._id }),
            ReadingHistory.deleteMany({ article: article._id }),
            Comment.deleteMany({ article: article._id })
        ]);
        await article.deleteOne();
        return res.json({ message: "Article deleted" });
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
});

router.patch("/:id/approve", allowRoles("ADMIN"), async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid article ID" });
        const article = await Article.findOneAndUpdate(
            { _id: req.params.id, status: "PENDING" },
            { $set: { status: "APPROVED", reviewedBy: req.user._id, reviewedAt: new Date(), publishedAt: new Date(), rejectionReason: "" } },
            { new: true, runValidators: true }
        );
        if (!article) return res.status(404).json({ message: "Pending article not found" });
        const author = await User.findById(article.author).select("preferences.articleUpdates");
        if (author?.preferences?.articleUpdates !== false) {
            await Notification.create({
                user: article.author,
                type: "ARTICLE",
                title: "Your article is published",
                message: `"${article.title}" has been approved and is now available.`,
                link: `/articles/${article.slug || article._id}`
            });
        }
        return res.json({ message: "Article approved and published", article });
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
});

router.patch("/:id/reject", allowRoles("ADMIN"), async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid article ID" });
        const reason = typeof req.body.reason === "string" ? req.body.reason.trim().slice(0, 500) : "";
        const article = await Article.findOneAndUpdate(
            { _id: req.params.id, status: "PENDING" },
            { $set: { status: "REJECTED", reviewedBy: req.user._id, reviewedAt: new Date(), rejectionReason: reason } },
            { new: true, runValidators: true }
        );
        if (!article) return res.status(404).json({ message: "Pending article not found" });
        const author = await User.findById(article.author).select("preferences.articleUpdates");
        if (author?.preferences?.articleUpdates !== false) {
            await Notification.create({
                user: article.author,
                type: "ARTICLE",
                title: "Your article needs an update",
                message: reason || `"${article.title}" was not approved. Review the article and try again.`,
                link: `/dashboard/articles/${article._id}/edit`
            });
        }
        return res.json({ message: "Article rejected", article });
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
});

module.exports = router;
