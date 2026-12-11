const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 6 },
    role: { type: String, enum: ["READER", "AUTHOR", "CONTRIBUTOR", "ADMIN"], default: "READER" },
    username: { type: String, trim: true, lowercase: true, unique: true, sparse: true, minlength: 3, maxlength: 30 },
    avatar: { type: String, default: "" },
    headline: { type: String, trim: true, maxlength: 120, default: "" },
    bio: { type: String, trim: true, maxlength: 1000, default: "" },
    location: { type: String, trim: true, maxlength: 100, default: "" },
    website: { type: String, trim: true, maxlength: 200, default: "" },
    socialLinks: {
        github: { type: String, trim: true, default: "" },
        linkedin: { type: String, trim: true, default: "" },
        x: { type: String, trim: true, default: "" }
    },
    preferences: {
        emailNotifications: { type: Boolean, default: true },
        articleUpdates: { type: Boolean, default: true },
        commentNotifications: { type: Boolean, default: true },
        readingFontSize: { type: String, enum: ["small", "medium", "large"], default: "medium" }
    }
}, { timestamps: true });

module.exports = mongoose.model("User", userSchema);
