const Category = require("./Category");

const categories = [
    "Artificial Intelligence",
    "Machine Learning",
    "Web Development",
    "React and JavaScript",
    "Python Programming",
    "Cybersecurity",
    "Cloud Computing",
    "Mobile Applications",
    "Gadgets and Reviews",
    "Software and Technology News"
];

function categorySlug(name) {
    return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

async function seedCategories() {
    await Promise.all(categories.map(name => Category.updateOne(
        { slug: categorySlug(name) },
        { $setOnInsert: { name, slug: categorySlug(name) } },
        { upsert: true }
    )));
}

module.exports = { seedCategories };
