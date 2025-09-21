const express = require("express");
const { User } = require("../../database/models");
const bcrypt = require("bcryptjs");

const router = express.Router();

// Get all users
router.get("/", async (req, res) => {
  try {
    const users = await User.findAll({
      attributes: { exclude: ["password"] }, // Don't send passwords
      order: [["fullName", "ASC"]],
    });
    res.json(users);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get user by ID
router.get("/:id", async (req, res) => {
  try {
    const user = await User.findByPk(req.params.id, {
      attributes: { exclude: ["password"] }, // Don't send password
    });
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create new user
router.post("/", async (req, res) => {
  try {
    const { username, password, fullName, role } = req.body;

    // Validation
    if (!username || !password || !fullName) {
      return res.status(400).json({
        error: "Username, password, and full name are required",
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        error: "Password must be at least 6 characters long",
      });
    }

    // Check if username already exists
    const existingUser = await User.findOne({ where: { username } });
    if (existingUser) {
      return res.status(400).json({
        error: "Username already exists",
      });
    }

    const user = await User.create({
      username,
      password, // Will be hashed by the model hook
      fullName,
      role: role || "cashier",
    });

    // Return user without password
    const { password: _, ...userWithoutPassword } = user.toJSON();
    res.status(201).json(userWithoutPassword);
  } catch (error) {
    if (error.name === "SequelizeUniqueConstraintError") {
      return res.status(400).json({ error: "Username already exists" });
    }
    res.status(500).json({ error: error.message });
  }
});

// Update user
router.put("/:id", async (req, res) => {
  try {
    const { username, password, fullName, role, isActive } = req.body;

    const user = await User.findByPk(req.params.id);
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    // Validation
    if (username && username !== user.username) {
      const existingUser = await User.findOne({ where: { username } });
      if (existingUser) {
        return res.status(400).json({ error: "Username already exists" });
      }
    }

    if (password && password.length < 6) {
      return res.status(400).json({
        error: "Password must be at least 6 characters long",
      });
    }

    // Update fields
    const updateData = {};
    if (username) updateData.username = username;
    if (password) updateData.password = password; // Will be hashed by the model hook
    if (fullName) updateData.fullName = fullName;
    if (role) updateData.role = role;
    if (isActive !== undefined) updateData.isActive = isActive;

    await user.update(updateData);

    // Return updated user without password
    const updatedUser = await User.findByPk(req.params.id, {
      attributes: { exclude: ["password"] },
    });
    res.json(updatedUser);
  } catch (error) {
    if (error.name === "SequelizeUniqueConstraintError") {
      return res.status(400).json({ error: "Username already exists" });
    }
    res.status(500).json({ error: error.message });
  }
});

// Delete user
router.delete("/:id", async (req, res) => {
  try {
    const user = await User.findByPk(req.params.id);
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    // Check if this is the last admin user
    if (user.role === "admin") {
      const adminCount = await User.count({
        where: { role: "admin", isActive: true },
      });
      if (adminCount <= 1) {
        return res.status(400).json({
          error: "Cannot delete the last admin user",
        });
      }
    }

    await user.destroy();
    res.json({ message: "User deleted successfully" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Toggle user active status
router.patch("/:id/toggle-status", async (req, res) => {
  try {
    const user = await User.findByPk(req.params.id);
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    // Check if this is the last active admin user
    if (user.role === "admin" && user.isActive) {
      const activeAdminCount = await User.count({
        where: { role: "admin", isActive: true },
      });
      if (activeAdminCount <= 1) {
        return res.status(400).json({
          error: "Cannot deactivate the last active admin user",
        });
      }
    }

    await user.update({ isActive: !user.isActive });

    // Return updated user without password
    const updatedUser = await User.findByPk(req.params.id, {
      attributes: { exclude: ["password"] },
    });
    res.json(updatedUser);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
