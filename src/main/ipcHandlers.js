const {
  User,
  Category,
  Item,
  Order,
  OrderItem,
  Setting,
  sequelize,
} = require("../database/models");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { Op } = require("sequelize");
const moment = require("moment");

// Function to setup IPC handlers - to be called from main.js
function setupIpcHandlers(ipcMain) {
  // User management
  ipcMain.handle("db:getUsers", async () => {
    try {
      const users = await User.findAll({
        attributes: { exclude: ["password"] },
      });
      return { success: true, data: users };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle("db:createUser", async (event, userData) => {
    try {
      const user = await User.create(userData);
      const { password, ...userWithoutPassword } = user.toJSON();
      return { success: true, data: userWithoutPassword };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle("db:updateUser", async (event, id, userData) => {
    try {
      const user = await User.findByPk(id);
      if (!user) {
        return { success: false, error: "المستخدم غير موجود" };
      }
      await user.update(userData);
      const { password, ...userWithoutPassword } = user.toJSON();
      return { success: true, data: userWithoutPassword };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle("db:deleteUser", async (event, id) => {
    try {
      const user = await User.findByPk(id);
      if (!user) {
        return { success: false, error: "المستخدم غير موجود" };
      }
      await user.destroy();
      return { success: true, message: "تم حذف المستخدم بنجاح" };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  // Authentication
  ipcMain.handle("auth:login", async (event, username, password) => {
    try {
      const user = await User.findOne({ where: { username } });
      if (!user) {
        return {
          success: false,
          error: "اسم المستخدم أو كلمة المرور غير صحيحة",
        };
      }

      const isValid = await bcrypt.compare(password, user.password);
      if (!isValid) {
        return {
          success: false,
          error: "اسم المستخدم أو كلمة المرور غير صحيحة",
        };
      }

      const { password: _, ...userWithoutPassword } = user.toJSON();
      return { success: true, data: userWithoutPassword };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle("db:authenticateUser", async (event, credentials) => {
    try {
      const user = await User.findOne({
        where: { username: credentials.username },
      });
      if (!user) {
        return {
          success: false,
          error: "اسم المستخدم أو كلمة المرور غير صحيحة",
        };
      }

      const isValid = await bcrypt.compare(credentials.password, user.password);
      if (!isValid) {
        return {
          success: false,
          error: "اسم المستخدم أو كلمة المرور غير صحيحة",
        };
      }

      const { password: _, ...userWithoutPassword } = user.toJSON();
      return { success: true, data: userWithoutPassword };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  // Categories
  ipcMain.handle("db:getCategories", async () => {
    try {
      const categories = await Category.findAll({ where: { deletedAt: null } });
      return { success: true, data: categories };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle("db:createCategory", async (event, categoryData) => {
    try {
      const category = await Category.create(categoryData);
      return { success: true, data: category };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle("db:updateCategory", async (event, id, categoryData) => {
    try {
      const category = await Category.findByPk(id);
      if (!category) {
        return { success: false, error: "الفئة غير موجودة" };
      }
      await category.update(categoryData);
      return { success: true, data: category };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle("db:deleteCategory", async (event, id) => {
    try {
      const category = await Category.findByPk(id);
      if (!category) {
        return { success: false, error: "الفئة غير موجودة" };
      }
      await category.update({ deletedAt: new Date() });
      return { success: true, message: "تم حذف الفئة بنجاح" };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  // Items
  ipcMain.handle("db:getItems", async (event, categoryId = null) => {
    try {
      const where = { deletedAt: null };
      if (categoryId) {
        where.categoryId = categoryId;
      }
      const items = await Item.findAll({
        where,
        include: [{ model: Category, as: "category" }],
      });
      return { success: true, data: items };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle("db:createItem", async (event, itemData) => {
    try {
      const item = await Item.create(itemData);
      return { success: true, data: item };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle("db:updateItem", async (event, id, itemData) => {
    try {
      const item = await Item.findByPk(id);
      if (!item) {
        return { success: false, error: "الصنف غير موجود" };
      }
      await item.update(itemData);
      return { success: true, data: item };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle("db:deleteItem", async (event, id) => {
    try {
      const item = await Item.findByPk(id);
      if (!item) {
        return { success: false, error: "الصنف غير موجود" };
      }
      await item.update({ deletedAt: new Date() });
      return { success: true, message: "تم حذف الصنف بنجاح" };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  // Orders
  ipcMain.handle("db:getOrders", async (event, filters = {}) => {
    try {
      const where = {};
      if (filters.dateFrom) {
        where.createdAt = { [Op.gte]: filters.dateFrom };
      }
      if (filters.dateTo) {
        where.createdAt = { ...where.createdAt, [Op.lte]: filters.dateTo };
      }
      if (filters.status) {
        where.status = filters.status;
      }

      const orders = await Order.findAll({
        where,
        include: [
          {
            model: OrderItem,
            as: "items",
            include: [{ model: Item, as: "item" }],
          },
          { model: User, as: "user", attributes: ["id", "name", "email"] },
        ],
        order: [["createdAt", "DESC"]],
      });
      return { success: true, data: orders };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle("db:createOrder", async (event, orderData) => {
    const transaction = await sequelize.transaction();
    try {
      const { items, ...orderInfo } = orderData;

      // Create order
      const order = await Order.create(orderInfo, { transaction });

      // Create order items
      const orderItems = await Promise.all(
        items.map((item) =>
          OrderItem.create(
            {
              orderId: order.id,
              itemId: item.itemId,
              quantity: item.quantity,
              price: item.price,
              subtotal: item.quantity * item.price,
            },
            { transaction }
          )
        )
      );

      await transaction.commit();

      // Fetch complete order with items
      const completeOrder = await Order.findByPk(order.id, {
        include: [
          {
            model: OrderItem,
            as: "items",
            include: [{ model: Item, as: "item" }],
          },
        ],
      });

      return { success: true, data: completeOrder };
    } catch (error) {
      await transaction.rollback();
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle("db:updateOrderStatus", async (event, id, status) => {
    try {
      const order = await Order.findByPk(id);
      if (!order) {
        return { success: false, error: "الطلب غير موجود" };
      }
      await order.update({ status });
      return { success: true, data: order };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  // Settings
  ipcMain.handle("db:getSettings", async () => {
    try {
      const settings = await Setting.findAll();
      const settingsObj = {};
      settings.forEach((setting) => {
        settingsObj[setting.key] = setting.value;
      });
      return { success: true, data: settingsObj };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle("db:updateSettings", async (event, settingsData) => {
    try {
      const promises = Object.entries(settingsData).map(([key, value]) =>
        Setting.upsert({ key, value })
      );
      await Promise.all(promises);
      return { success: true, message: "تم تحديث الإعدادات بنجاح" };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  // Statistics and Reports
  ipcMain.handle("db:getDashboardStats", async () => {
    try {
      const today = moment().startOf("day").toDate();
      const tomorrow = moment().endOf("day").toDate();

      const [
        todayOrders,
        todayRevenue,
        totalItems,
        totalCategories,
        recentOrders,
      ] = await Promise.all([
        Order.count({
          where: {
            createdAt: { [Op.between]: [today, tomorrow] },
          },
        }),
        Order.sum("total", {
          where: {
            createdAt: { [Op.between]: [today, tomorrow] },
            status: "completed",
          },
        }),
        Item.count({ where: { deletedAt: null } }),
        Category.count({ where: { deletedAt: null } }),
        Order.findAll({
          limit: 5,
          order: [["createdAt", "DESC"]],
          include: [
            { model: User, as: "user", attributes: ["name"] },
            {
              model: OrderItem,
              as: "items",
              include: [{ model: Item, as: "item", attributes: ["name"] }],
            },
          ],
        }),
      ]);

      return {
        success: true,
        data: {
          todayOrders: todayOrders || 0,
          todayRevenue: todayRevenue || 0,
          totalItems: totalItems || 0,
          totalCategories: totalCategories || 0,
          recentOrders: recentOrders || [],
        },
      };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  // Activation check
  ipcMain.handle("db:checkActivation", async () => {
    try {
      const activationSetting = await Setting.findOne({
        where: { key: "activation_code" },
      });
      return {
        success: true,
        data: { isActivated: !!activationSetting },
      };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle("db:activate", async (event, code) => {
    try {
      // Simple activation - in real app, validate against server
      console.log("Activation code received:", code);
      if (code === "ARABIC-POS-2024") {
        await Setting.upsert({ key: "activation_code", value: code });
        return { success: true, message: "تم تفعيل النظام بنجاح" };
      } else {
        return { success: false, error: "رمز التفعيل غير صحيح" };
      }
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  // App activation (alias for db:activate)
  ipcMain.handle("app:activate", async (event, code) => {
    try {
      const response = await fetch(
        "https://khabna-backend-test.vercel.app/activation-code/check",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code }),
        }
      );

      // Parse the response JSON
      const result = await response.json();

      // Validate the response structure and success status
      if (!result) {
        return {
          success: false,
          error: "استجابة غير صالحة من الخادم",
        };
      }

      console.log("Activation response:", result);

      if (result.error) {
        return {
          success: false,
          error: result.message || "رمز التفعيل غير صحيح",
        };
      }

      // If validation is successful, save the activation code
      await Setting.upsert({ key: "activation_code", value: code });

      return { success: true, message: "تم تفعيل النظام بنجاح" };
    } catch (error) {
      // Handle network errors, JSON parsing errors, etc.
      if (error.name === "TypeError" && error.message.includes("fetch")) {
        return {
          success: false,
          error: "لا يمكن الاتصال بالخادم. تحقق من الاتصال بالإنترنت",
        };
      }
      return {
        success: false,
        error: `خطأ في التفعيل: ${error.message}`,
      };
    }
  });

  // get activation status
  ipcMain.handle("app:isActivated", async () => {
    try {
      const activationSetting = await Setting.findOne({
        where: { key: "activation_code" },
      });
      return { success: true, data: !!activationSetting };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });
}

module.exports = { setupIpcHandlers };
