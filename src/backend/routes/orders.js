const express = require("express");
const {
  Order,
  OrderItem,
  Item,
  User,
  Category,
} = require("../../database/models");

const router = express.Router();

// Get all orders with items and user information
router.get("/", async (req, res) => {
  try {
    const orders = await Order.findAll({
      include: [
        {
          model: User,
          attributes: ["id", "username", "fullName"],
        },
        {
          model: OrderItem,
          include: [
            {
              model: Item,
              attributes: ["id", "nameAr", "nameEn"],
            },
          ],
        },
      ],
      order: [["createdAt", "DESC"]],
    });
    res.json(orders);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get order by ID
router.get("/:id", async (req, res) => {
  try {
    const order = await Order.findByPk(req.params.id, {
      include: [
        {
          model: User,
          attributes: ["id", "username", "fullName"],
        },
        {
          model: OrderItem,
          include: [
            {
              model: Item,
              attributes: ["id", "nameAr", "nameEn", "price"],
            },
          ],
        },
      ],
    });

    if (!order) {
      return res.status(404).json({ error: "Order not found" });
    }

    res.json(order);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create new order
router.post("/", async (req, res) => {
  try {
    const { totalAmount, paymentMethod, userId, items } = req.body;

    if (!totalAmount || totalAmount <= 0) {
      return res.status(400).json({ error: "Valid total amount is required" });
    }

    if (!paymentMethod || !["cash", "bank"].includes(paymentMethod)) {
      return res
        .status(400)
        .json({ error: "Valid payment method is required" });
    }

    if (!userId) {
      return res.status(400).json({ error: "User ID is required" });
    }

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: "Order items are required" });
    }

    // Verify user exists
    const user = await User.findByPk(userId);
    if (!user) {
      return res.status(400).json({ error: "User not found" });
    }

    // Generate order number
    const orderCount = await Order.count();
    const orderNumber = `ORD-${new Date().getFullYear()}-${String(
      orderCount + 1
    ).padStart(6, "0")}`;

    // Create the order
    const order = await Order.create({
      orderNumber,
      totalAmount,
      paymentMethod,
      userId,
    });

    // Create order items
    const orderItems = [];
    for (const item of items) {
      if (
        !item.itemId ||
        !item.quantity ||
        !item.unitPrice ||
        !item.totalPrice
      ) {
        throw new Error("Invalid item data");
      }

      // Verify item exists
      const itemExists = await Item.findByPk(item.itemId);
      if (!itemExists) {
        throw new Error(`Item with ID ${item.itemId} not found`);
      }

      const orderItem = await OrderItem.create({
        orderId: order.id,
        itemId: item.itemId,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        totalPrice: item.totalPrice,
      });

      orderItems.push(orderItem);
    }

    // Fetch the created order with all relations
    const createdOrder = await Order.findByPk(order.id, {
      include: [
        {
          model: User,
          attributes: ["id", "username", "fullName"],
        },
        {
          model: OrderItem,
          include: [
            {
              model: Item,
              attributes: ["id", "nameAr", "nameEn", "price"],
            },
          ],
        },
      ],
    });

    res.status(201).json(createdOrder);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update order status (if needed)
router.put("/:id", async (req, res) => {
  try {
    const order = await Order.findByPk(req.params.id);
    if (!order) {
      return res.status(404).json({ error: "Order not found" });
    }

    const { paymentMethod } = req.body;

    if (paymentMethod && !["cash", "bank"].includes(paymentMethod)) {
      return res
        .status(400)
        .json({ error: "Valid payment method is required" });
    }

    await order.update({
      paymentMethod: paymentMethod || order.paymentMethod,
    });

    // Fetch updated order with relations
    const updatedOrder = await Order.findByPk(order.id, {
      include: [
        {
          model: User,
          attributes: ["id", "username", "fullName"],
        },
        {
          model: OrderItem,
          include: [
            {
              model: Item,
              attributes: ["id", "nameAr", "nameEn", "price"],
            },
          ],
        },
      ],
    });

    res.json(updatedOrder);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete order (soft delete or hard delete)
router.delete("/:id", async (req, res) => {
  try {
    const order = await Order.findByPk(req.params.id);
    if (!order) {
      return res.status(404).json({ error: "Order not found" });
    }

    // Delete order items first
    await OrderItem.destroy({
      where: { orderId: order.id },
    });

    // Delete the order
    await order.destroy();

    res.json({ message: "Order deleted successfully" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get orders by date range
router.get("/date/:startDate/:endDate", async (req, res) => {
  try {
    const { startDate, endDate } = req.params;

    const orders = await Order.findAll({
      where: {
        createdAt: {
          [require("sequelize").Op.between]: [
            new Date(startDate),
            new Date(endDate),
          ],
        },
      },
      include: [
        {
          model: User,
          attributes: ["id", "username", "fullName"],
        },
        {
          model: OrderItem,
          include: [
            {
              model: Item,
              attributes: ["id", "nameAr", "nameEn"],
            },
          ],
        },
      ],
      order: [["createdAt", "DESC"]],
    });

    res.json(orders);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get orders summary/statistics
router.get("/stats/summary", async (req, res) => {
  try {
    const totalOrders = await Order.count();
    const totalRevenue = await Order.sum("totalAmount");
    const todayOrders = await Order.count({
      where: {
        createdAt: {
          [require("sequelize").Op.gte]: new Date(
            new Date().setHours(0, 0, 0, 0)
          ),
        },
      },
    });
    const todayRevenue = await Order.sum("totalAmount", {
      where: {
        createdAt: {
          [require("sequelize").Op.gte]: new Date(
            new Date().setHours(0, 0, 0, 0)
          ),
        },
      },
    });

    res.json({
      totalOrders: totalOrders || 0,
      totalRevenue: totalRevenue || 0,
      todayOrders: todayOrders || 0,
      todayRevenue: todayRevenue || 0,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
