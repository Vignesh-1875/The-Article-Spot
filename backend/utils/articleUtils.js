const mongoose = require("mongoose");
const Article = require("../models/Article");

function slugify(value) {
    return String(value || "")
        .normalize("NFKD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 100);
}

async function uniqueSlug(title, excludeId) {
    const base = slugify(title) || "article";
    let slug = base;
    let suffix = 2;
    while (await Article.exists({
        slug,
        ...(excludeId && mongoose.isValidObjectId(excludeId) ? { _id: { $ne: excludeId } } : {})
    })) {
        slug = `${base}-${suffix}`;
        suffix += 1;
    }
    return slug;
}

function isImageReference(value) {
    if (!value) return true;
    if (/^https:\/\/[^\s]+$/i.test(value)) return true;
    return /^data:image\/(png|jpeg|webp|gif);base64,[a-z0-9+/=]+$/i.test(value)
        && value.length <= 3_000_000;
}

function normalizeTags(value) {
    const tags = Array.isArray(value) ? value : String(value || "").split(",");
    return [...new Set(tags.map(tag => String(tag).trim().toLowerCase()).filter(Boolean))].slice(0, 12);
}

module.exports = { isImageReference, normalizeTags, slugify, uniqueSlug };
