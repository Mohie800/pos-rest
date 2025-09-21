const express = require("express");
const { Item, Category } = require("../../database/models");

const router = express.Router();

// Get all items with category information
router.get("/", async (req, res) => {
  try {
    const items = await Item.findAll({
      include: [
        {
          model: Category,
          as: "Category",
          attributes: ["id", "nameAr", "nameEn"],
        },
      ],
      order: [["nameAr", "ASC"]],
    });
    res.json(items);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get item by ID
router.get("/:id", async (req, res) => {
  try {
    const item = await Item.findByPk(req.params.id, {
      include: [
        {
          model: Category,
          as: "Category",
          attributes: ["id", "nameAr", "nameEn"],
        },
      ],
    });
    if (!item) {
      return res.status(404).json({ error: "Item not found" });
    }
    res.json(item);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create new item
router.post("/", async (req, res) => {
  try {
    const { nameAr, nameEn, description, price, categoryId, barcode, image } =
      req.body;

    if (!nameAr) {
      return res.status(400).json({ error: "Arabic name is required" });
    }

    if (!price || price <= 0) {
      return res.status(400).json({ error: "Valid price is required" });
    }

    // Check if category exists
    if (categoryId) {
      const category = await Category.findByPk(categoryId);
      if (!category) {
        return res.status(400).json({ error: "Category not found" });
      }
    }

    const item = await Item.create({
      nameAr,
      nameEn,
      description,
      price,
      categoryId,
      barcode,
      image,
    });

    // Fetch the created item with category information
    const createdItem = await Item.findByPk(item.id, {
      include: [
        {
          model: Category,
          as: "Category",
          attributes: ["id", "nameAr", "nameEn"],
        },
      ],
    });

    res.status(201).json(createdItem);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update item
router.put("/:id", async (req, res) => {
  try {
    const item = await Item.findByPk(req.params.id);
    if (!item) {
      return res.status(404).json({ error: "Item not found" });
    }

    const {
      nameAr,
      nameEn,
      description,
      price,
      categoryId,
      isActive,
      barcode,
      image,
    } = req.body;

    if (!nameAr) {
      return res.status(400).json({ error: "Arabic name is required" });
    }

    if (!price || price <= 0) {
      return res.status(400).json({ error: "Valid price is required" });
    }

    // Check if category exists
    if (categoryId) {
      const category = await Category.findByPk(categoryId);
      if (!category) {
        return res.status(400).json({ error: "Category not found" });
      }
    }

    await item.update({
      nameAr,
      nameEn,
      description,
      price,
      categoryId,
      isActive,
      barcode,
      image,
    });

    // Fetch the updated item with category information
    const updatedItem = await Item.findByPk(item.id, {
      include: [
        {
          model: Category,
          as: "Category",
          attributes: ["id", "nameAr", "nameEn"],
        },
      ],
    });

    res.json(updatedItem);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete item
router.delete("/:id", async (req, res) => {
  try {
    const item = await Item.findByPk(req.params.id);
    if (!item) {
      return res.status(404).json({ error: "Item not found" });
    }

    await item.destroy();
    res.json({ message: "Item deleted successfully" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
