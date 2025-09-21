const { sequelize, User, Category, Item, Setting } = require("./models");

async function initializeDatabase() {
  try {
    await sequelize.authenticate();
    console.log("Database connection established successfully.");

    // Sync all models
    await sequelize.sync({ force: false });
    console.log("Database models synchronized.");

    // Check if activation is needed
    const activationSetting = await Setting.findByPk("app_activated");
    if (!activationSetting) {
      await Setting.create({
        key: "app_activated",
        value: "false",
      });
    }

    // Create default settings
    await createDefaultSettings();

    return true;
  } catch (error) {
    console.error("Unable to connect to the database:", error);
    return false;
  }
}

async function createDefaultSettings() {
  const defaultSettings = [
    { key: "restaurant_name", value: "مطعم الأصالة" },
    { key: "restaurant_address", value: "شارع الملك فهد، الرياض" },
    { key: "restaurant_phone", value: "+966501234567" },
    { key: "tax_rate", value: "15" },
    { key: "currency", value: "جنيه سودني" },
    { key: "receipt_footer", value: "شكراً لزيارتكم - نتطلع لخدمتكم مرة أخرى" },
  ];

  for (const setting of defaultSettings) {
    const existing = await Setting.findByPk(setting.key);
    if (!existing) {
      await Setting.create(setting);
    }
  }
}

module.exports = { initializeDatabase };
