const mongoose = require("mongoose");

const readingHistorySchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    article: { type: mongoose.Schema.Types.ObjectId, ref: "Article", required: true },
    progress: { type: Number, min: 0, max: 100, default: 0 },
    readingSeconds: { type: Number, min: 0, default: 0 },
    lastReadAt: { type: Date, default: Date.now }
}, { timestamps: true });

readingHistorySchema.index({ user: 1, article: 1 }, { unique: true });
readingHistorySchema.index({ user: 1, lastReadAt: -1 });

module.exports = mongoose.model("ReadingHistory", readingHistorySchema);
