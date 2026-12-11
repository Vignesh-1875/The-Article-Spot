const mongoose = require("mongoose");

const userInterestSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    category: { type: String, required: true, lowercase: true, trim: true }
}, { timestamps: true });

userInterestSchema.index({ user: 1, category: 1 }, { unique: true });

module.exports = mongoose.model("UserInterest", userInterestSchema);
