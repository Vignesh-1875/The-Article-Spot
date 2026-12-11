const mongoose = require("mongoose");

const commentSchema = new mongoose.Schema({
    article: { type: mongoose.Schema.Types.ObjectId, ref: "Article", required: true },
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    content: { type: String, required: true, trim: true, maxlength: 2000 },
    status: { type: String, enum: ["PENDING", "APPROVED"], default: "APPROVED" }
}, { timestamps: true });

commentSchema.index({ article: 1, status: 1, createdAt: -1 });

module.exports = mongoose.model("Comment", commentSchema);
