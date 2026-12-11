const mongoose = require("mongoose");

const articleSchema = new mongoose.Schema({
    title: { type: String, trim: true, maxlength: 200, default: "" },
    subtitle: { type: String, trim: true, maxlength: 240, default: "" },
    slug: { type: String, trim: true, lowercase: true, unique: true, sparse: true, index: true },
    description: { type: String, trim: true, maxlength: 500, default: "" },
    content: { type: String, trim: true, default: "" },
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    category: { type: String, trim: true, lowercase: true, default: "software-and-technology-news" },
    tags: [{ type: String, trim: true, lowercase: true }],
    coverImage: { type: String, default: "" },
    status: {
        type: String,
        enum: ["DRAFT", "PENDING", "APPROVED", "REJECTED", "SCHEDULED"],
        default: "PENDING"
    },
    featured: { type: Boolean, default: false },
    views: { type: Number, min: 0, default: 0 },
    seoTitle: { type: String, trim: true, maxlength: 70, default: "" },
    seoDescription: { type: String, trim: true, maxlength: 170, default: "" },
    publishAt: { type: Date, default: null },
    publishedAt: { type: Date, default: null },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    reviewedAt: { type: Date, default: null },
    rejectionReason: { type: String, default: "" }
}, { timestamps: true });

articleSchema.index({ status: 1, publishedAt: -1 });
articleSchema.index({ author: 1, updatedAt: -1 });
articleSchema.index({ category: 1, status: 1 });

module.exports = mongoose.model("Article", articleSchema);
