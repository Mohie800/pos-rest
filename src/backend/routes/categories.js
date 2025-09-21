const express = require("express");
const { Category } = require("../../database/models");

const router = express.Router();

// Get all categories
router.get("/", async (req, res) => {
  try {
    const categories = await Category.findAll({
      order: [
        ["sortOrder", "ASC"],
        ["nameAr", "ASC"],
      ],
    });
    res.json(categories);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get category by ID
router.get("/:id", async (req, res) => {
  try {
    const category = await Category.findByPk(req.params.id);
    if (!category) {
      return res.status(404).json({ error: "Category not found" });
    }
    res.json(category);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create new category
router.post("/", async (req, res) => {
  try {
    const { nameAr, nameEn, description, sortOrder } = req.body;

    if (!nameAr) {
      return res.status(400).json({ error: "Arabic name is required" });
    }

    const category = await Category.create({
      nameAr,
      nameEn,
      description,
      sortOrder: sortOrder || 0,
    });
    res.status(201).json(category);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update category
router.put("/:id", async (req, res) => {
  try {
    const category = await Category.findByPk(req.params.id);
    if (!category) {
      return res.status(404).json({ error: "Category not found" });
    }

    const { nameAr, nameEn, description, isActive, sortOrder } = req.body;

    if (!nameAr) {
      return res.status(400).json({ error: "Arabic name is required" });
    }

    await category.update({
      nameAr,
      nameEn,
      description,
      isActive,
      sortOrder,
    });

    res.json(category);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete category
router.delete("/:id", async (req, res) => {
  try {
    const category = await Category.findByPk(req.params.id);
    if (!category) {
      return res.status(404).json({ error: "Category not found" });
    }

    await category.destroy();
    res.json({ message: "Category deleted successfully" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
