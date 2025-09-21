const express = require("express");
const { Op } = require("sequelize");
const {
  Order,
  OrderItem,
  Item,
  User,
  Category,
} = require("../../database/models");

const router = express.Router();

// Helper function to get date ranges
const getDateRange = (period, customStart = null, customEnd = null) => {
  const now = new Date();
  let startDate, endDate;

  if (period === "custom" && customStart && customEnd) {
    startDate = new Date(customStart);
    endDate = new Date(customEnd);
    endDate.setHours(23, 59, 59, 999);
  } else {
    switch (period) {
      case "daily":
        startDate = new Date(now.setHours(0, 0, 0, 0));
        endDate = new Date(now.setHours(23, 59, 59, 999));
        break;
      case "weekly":
        const startOfWeek = new Date(now);
        startOfWeek.setDate(now.getDate() - now.getDay());
        startDate = new Date(startOfWeek.setHours(0, 0, 0, 0));
        endDate = new Date(now.setHours(23, 59, 59, 999));
        break;
      case "monthly":
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        endDate = new Date(
          now.getFullYear(),
          now.getMonth() + 1,
          0,
          23,
          59,
          59,
          999
        );
        break;
      case "yearly":
        startDate = new Date(now.getFullYear(), 0, 1);
        endDate = new Date(now.getFullYear(), 11, 31, 23, 59, 59, 999);
        break;
      default:
        startDate = new Date(now.setHours(0, 0, 0, 0));
        endDate = new Date(now.setHours(23, 59, 59, 999));
    }
  }

  return { startDate, endDate };
};

// Get sales summary report
router.get("/sales-summary/:period", async (req, res) => {
  try {
    const { period } = req.params;
    const { startDate: customStart, endDate: customEnd } = req.query;
    const { startDate, endDate } = getDateRange(period, customStart, customEnd);

    // Get orders in date range
    const orders = await Order.findAll({
      where: {
        createdAt: {
          [Op.between]: [startDate, endDate],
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
              attributes: ["id", "nameAr", "nameEn", "price"],
              include: [
                {
                  model: Category,
                  attributes: ["id", "nameAr", "nameEn"],
                },
              ],
            },
          ],
        },
      ],
    });

    // Calculate metrics
    const totalRevenue = orders.reduce(
      (sum, order) => sum + parseFloat(order.totalAmount),
      0
    );
    const totalOrders = orders.length;
    const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

    // Payment method breakdown
    const cashOrders = orders.filter((order) => order.paymentMethod === "cash");
    const bankOrders = orders.filter((order) => order.paymentMethod === "bank");
    const cashRevenue = cashOrders.reduce(
      (sum, order) => sum + parseFloat(order.totalAmount),
      0
    );
    const bankRevenue = bankOrders.reduce(
      (sum, order) => sum + parseFloat(order.totalAmount),
      0
    );

    // Top selling items
    const itemSales = {};
    orders.forEach((order) => {
      order.OrderItems.forEach((orderItem) => {
        const itemId = orderItem.Item.id;
        const itemName = orderItem.Item.nameAr;
        const quantity = orderItem.quantity;
        const revenue = parseFloat(orderItem.totalPrice);

        if (!itemSales[itemId]) {
          itemSales[itemId] = {
            id: itemId,
            name: itemName,
            nameEn: orderItem.Item.nameEn,
            categoryName: orderItem.Item.Category?.nameAr || "غير محدد",
            quantity: 0,
            revenue: 0,
          };
        }
        itemSales[itemId].quantity += quantity;
        itemSales[itemId].revenue += revenue;
      });
    });

    const topSellingItems = Object.values(itemSales)
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 10);

    // Category breakdown
    const categoryBreakdown = {};
    orders.forEach((order) => {
      order.OrderItems.forEach((orderItem) => {
        const categoryName = orderItem.Item.Category?.nameAr || "غير محدد";
        const revenue = parseFloat(orderItem.totalPrice);
        const quantity = orderItem.quantity;

        if (!categoryBreakdown[categoryName]) {
          categoryBreakdown[categoryName] = {
            name: categoryName,
            revenue: 0,
            quantity: 0,
            orders: new Set(),
          };
        }
        categoryBreakdown[categoryName].revenue += revenue;
        categoryBreakdown[categoryName].quantity += quantity;
        categoryBreakdown[categoryName].orders.add(order.id);
      });
    });

    // Convert sets to counts
    Object.values(categoryBreakdown).forEach((category) => {
      category.orders = category.orders.size;
    });

    // Daily breakdown for trend analysis
    const dailyBreakdown = {};
    orders.forEach((order) => {
      const date = new Date(order.createdAt).toISOString().split("T")[0];
      if (!dailyBreakdown[date]) {
        dailyBreakdown[date] = {
          date,
          revenue: 0,
          orders: 0,
        };
      }
      dailyBreakdown[date].revenue += parseFloat(order.totalAmount);
      dailyBreakdown[date].orders += 1;
    });

    // Monthly comparison (if period is not daily)
    let monthlyComparison = null;
    if (period !== "daily") {
      const lastMonthStart = new Date(startDate);
      lastMonthStart.setMonth(lastMonthStart.getMonth() - 1);
      const lastMonthEnd = new Date(endDate);
      lastMonthEnd.setMonth(lastMonthEnd.getMonth() - 1);

      const lastMonthOrders = await Order.findAll({
        where: {
          createdAt: {
            [Op.between]: [lastMonthStart, lastMonthEnd],
          },
        },
      });

      const lastMonthRevenue = lastMonthOrders.reduce(
        (sum, order) => sum + parseFloat(order.totalAmount),
        0
      );
      const revenueGrowth =
        totalRevenue > 0 && lastMonthRevenue > 0
          ? ((totalRevenue - lastMonthRevenue) / lastMonthRevenue) * 100
          : 0;

      monthlyComparison = {
        currentRevenue: totalRevenue,
        previousRevenue: lastMonthRevenue,
        growth: revenueGrowth,
        currentOrders: totalOrders,
        previousOrders: lastMonthOrders.length,
        orderGrowth:
          totalOrders > 0 && lastMonthOrders.length > 0
            ? ((totalOrders - lastMonthOrders.length) /
                lastMonthOrders.length) *
              100
            : 0,
      };
    }

    // Peak hours analysis
    const hourlyBreakdown = {};
    orders.forEach((order) => {
      const hour = new Date(order.createdAt).getHours();
      if (!hourlyBreakdown[hour]) {
        hourlyBreakdown[hour] = {
          hour,
          revenue: 0,
          orders: 0,
        };
      }
      hourlyBreakdown[hour].revenue += parseFloat(order.totalAmount);
      hourlyBreakdown[hour].orders += 1;
    });

    const peakHours = Object.values(hourlyBreakdown)
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);

    const dailyTrend = Object.values(dailyBreakdown).sort((a, b) =>
      a.date.localeCompare(b.date)
    );

    res.json({
      period,
      dateRange: { startDate, endDate },
      summary: {
        totalRevenue,
        totalOrders,
        averageOrderValue,
        cashRevenue,
        bankRevenue,
        cashOrders: cashOrders.length,
        bankOrders: bankOrders.length,
      },
      monthlyComparison,
      topSellingItems,
      categoryBreakdown: Object.values(categoryBreakdown),
      dailyTrend,
      peakHours,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get detailed item performance report
router.get("/items-performance/:period", async (req, res) => {
  try {
    const { period } = req.params;
    const { startDate: customStart, endDate: customEnd } = req.query;
    const { startDate, endDate } = getDateRange(period, customStart, customEnd);

    const orderItems = await OrderItem.findAll({
      include: [
        {
          model: Order,
          where: {
            createdAt: {
              [Op.between]: [startDate, endDate],
            },
          },
          attributes: ["id", "createdAt", "paymentMethod"],
        },
        {
          model: Item,
          include: [
            {
              model: Category,
              attributes: ["id", "nameAr", "nameEn"],
            },
          ],
        },
      ],
    });

    const itemPerformance = {};
    orderItems.forEach((orderItem) => {
      const itemId = orderItem.Item.id;
      const itemName = orderItem.Item.nameAr;
      const quantity = orderItem.quantity;
      const revenue = parseFloat(orderItem.totalPrice);
      const unitPrice = parseFloat(orderItem.unitPrice);

      if (!itemPerformance[itemId]) {
        itemPerformance[itemId] = {
          id: itemId,
          name: itemName,
          nameEn: orderItem.Item.nameEn,
          categoryName: orderItem.Item.Category?.nameAr || "غير محدد",
          quantitySold: 0,
          totalRevenue: 0,
          averagePrice: 0,
          timesOrdered: 0,
          orders: new Set(),
        };
      }

      itemPerformance[itemId].quantitySold += quantity;
      itemPerformance[itemId].totalRevenue += revenue;
      itemPerformance[itemId].timesOrdered += 1;
      itemPerformance[itemId].orders.add(orderItem.Order.id);
    });

    // Calculate averages and convert sets
    Object.values(itemPerformance).forEach((item) => {
      item.averagePrice = item.totalRevenue / item.quantitySold;
      item.uniqueOrders = item.orders.size;
      delete item.orders;
    });

    const sortedByRevenue = Object.values(itemPerformance).sort(
      (a, b) => b.totalRevenue - a.totalRevenue
    );

    const sortedByQuantity = Object.values(itemPerformance).sort(
      (a, b) => b.quantitySold - a.quantitySold
    );

    res.json({
      period,
      dateRange: { startDate, endDate },
      byRevenue: sortedByRevenue,
      byQuantity: sortedByQuantity,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get customer/user performance report
router.get("/users-performance/:period", async (req, res) => {
  try {
    const { period } = req.params;
    const { startDate: customStart, endDate: customEnd } = req.query;
    const { startDate, endDate } = getDateRange(period, customStart, customEnd);

    const orders = await Order.findAll({
      where: {
        createdAt: {
          [Op.between]: [startDate, endDate],
        },
      },
      include: [
        {
          model: User,
          attributes: ["id", "username", "fullName"],
        },
      ],
    });

    const userPerformance = {};
    orders.forEach((order) => {
      const userId = order.User.id;
      const userName = order.User.fullName || order.User.username;
      const orderValue = parseFloat(order.totalAmount);

      if (!userPerformance[userId]) {
        userPerformance[userId] = {
          id: userId,
          name: userName,
          username: order.User.username,
          totalOrders: 0,
          totalRevenue: 0,
          averageOrderValue: 0,
        };
      }

      userPerformance[userId].totalOrders += 1;
      userPerformance[userId].totalRevenue += orderValue;
    });

    // Calculate averages
    Object.values(userPerformance).forEach((user) => {
      user.averageOrderValue = user.totalRevenue / user.totalOrders;
    });

    const sortedByRevenue = Object.values(userPerformance).sort(
      (a, b) => b.totalRevenue - a.totalRevenue
    );

    res.json({
      period,
      dateRange: { startDate, endDate },
      userPerformance: sortedByRevenue,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get advanced analytics
router.get("/analytics/:period", async (req, res) => {
  try {
    const { period } = req.params;
    const { startDate: customStart, endDate: customEnd } = req.query;
    const { startDate, endDate } = getDateRange(period, customStart, customEnd);

    // Get all orders in period
    const orders = await Order.findAll({
      where: {
        createdAt: {
          [Op.between]: [startDate, endDate],
        },
      },
      include: [
        {
          model: OrderItem,
          include: [
            {
              model: Item,
              include: [Category],
            },
          ],
        },
      ],
    });

    // Calculate advanced metrics
    const totalRevenue = orders.reduce(
      (sum, order) => sum + parseFloat(order.totalAmount),
      0
    );
    const totalOrders = orders.length;

    // Product performance analysis
    const itemPerformance = {};
    orders.forEach((order) => {
      order.OrderItems.forEach((orderItem) => {
        const itemId = orderItem.Item.id;
        if (!itemPerformance[itemId]) {
          itemPerformance[itemId] = {
            name: orderItem.Item.nameAr,
            totalQuantity: 0,
            totalRevenue: 0,
            timesOrdered: 0,
            profitMargin: 0, // Would need cost data
          };
        }
        itemPerformance[itemId].totalQuantity += orderItem.quantity;
        itemPerformance[itemId].totalRevenue += parseFloat(
          orderItem.totalPrice
        );
        itemPerformance[itemId].timesOrdered += 1;
      });
    });

    // ABC Analysis (by revenue)
    const sortedItems = Object.values(itemPerformance).sort(
      (a, b) => b.totalRevenue - a.totalRevenue
    );
    const totalItemRevenue = sortedItems.reduce(
      (sum, item) => sum + item.totalRevenue,
      0
    );

    let cumulativeRevenue = 0;
    const abcAnalysis = sortedItems.map((item) => {
      cumulativeRevenue += item.totalRevenue;
      const percentageOfTotal = (cumulativeRevenue / totalItemRevenue) * 100;

      let category = "C";
      if (percentageOfTotal <= 80) category = "A";
      else if (percentageOfTotal <= 95) category = "B";

      return {
        ...item,
        category,
        percentageOfTotal: (item.totalRevenue / totalItemRevenue) * 100,
      };
    });

    // Sales velocity (orders per day)
    const daysDiff = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24));
    const salesVelocity = {
      ordersPerDay: totalOrders / daysDiff,
      revenuePerDay: totalRevenue / daysDiff,
      averageOrdersPerHour: totalOrders / (daysDiff * 24),
    };

    // Payment method trends
    const paymentTrends = {
      cash: {
        count: orders.filter((o) => o.paymentMethod === "cash").length,
        revenue: orders
          .filter((o) => o.paymentMethod === "cash")
          .reduce((sum, o) => sum + parseFloat(o.totalAmount), 0),
      },
      bank: {
        count: orders.filter((o) => o.paymentMethod === "bank").length,
        revenue: orders
          .filter((o) => o.paymentMethod === "bank")
          .reduce((sum, o) => sum + parseFloat(o.totalAmount), 0),
      },
    };

    res.json({
      period,
      dateRange: { startDate, endDate },
      abcAnalysis: abcAnalysis.slice(0, 20), // Top 20 items
      salesVelocity,
      paymentTrends,
      keyMetrics: {
        totalRevenue,
        totalOrders,
        averageOrderValue: totalOrders > 0 ? totalRevenue / totalOrders : 0,
        totalItems: Object.keys(itemPerformance).length,
        bestSellingItem: sortedItems[0]?.name || "لا يوجد",
      },
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
