const express = require("express");
const categoriesRoutes = require("./categories");
const itemsRoutes = require("./items");
const ordersRoutes = require("./orders");
const reportsRoutes = require("./reports");
const usersRoutes = require("./users");

const router = express.Router();

// Mount route modules
router.use("/categories", categoriesRoutes);
router.use("/items", itemsRoutes);
router.use("/orders", ordersRoutes);
router.use("/reports", reportsRoutes);
router.use("/users", usersRoutes);

module.exports = router;
