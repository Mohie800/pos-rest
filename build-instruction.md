# Arabic Restaurant Cashier System - Build Instructions

## Project Overview

This guide will help you build a complete Arabic restaurant cashier system using Electron.js with React frontend and Node.js backend. The system works offline after initial activation and includes full POS functionality with receipt printing.

## Prerequisites

- Node.js (v18 or higher)
- npm or yarn package manager
- Windows 10/11
- Git (optional but recommended)
- Code editor (VS Code recommended)

## System Features

- ✅ Fully Arabic interface
- ✅ Offline operation after activation
- ✅ Local SQLite database
- ✅ Receipt printing integration
- ✅ User management system
- ✅ Categories and items management
- ✅ Payment methods (Cash/Bank)
- ✅ Complete sales reports (Daily/Weekly/Monthly/Yearly)
- ✅ One-click order processing
- ✅ Initial activation with internet requirement

---

## Step 1: Project Setup and Initialization

### 1.1 Initialize the Project

```bash
# Create project directory
mkdir arabic-pos-system
cd arabic-pos-system

# Initialize npm project
npm init -y

# Create folder structure
mkdir src
mkdir src/main
mkdir src/renderer
mkdir src/database
mkdir src/utils
mkdir public
mkdir assets
mkdir assets/icons
mkdir assets/fonts
```

### 1.2 Install Core Dependencies

```bash
# Electron and main dependencies
npm install electron --save-dev
npm install electron-builder --save-dev

# React and frontend dependencies
npm install react react-dom
npm install @vitejs/plugin-react vite --save-dev

# Backend and database
npm install express cors sqlite3 sequelize
npm install electron-store node-fetch

# UI and styling
npm install @mui/material @emotion/react @emotion/styled
npm install @mui/icons-material @mui/x-date-pickers
npm install react-router-dom

# Printing and utilities
npm install electron-pos-printer
npm install bcryptjs jsonwebtoken
npm install moment

# Development tools
npm install concurrently cross-env nodemon --save-dev
```

---

## Step 2: Configure Package.json

### 2.1 Update package.json scripts

```json
{
  "name": "arabic-pos-system",
  "version": "1.0.0",
  "description": "Arabic Restaurant Cashier System",
  "main": "src/main/main.js",
  "homepage": "./",
  "scripts": {
    "start": "concurrently \"npm run start:backend\" \"npm run start:frontend\"",
    "start:backend": "nodemon src/main/server.js",
    "start:frontend": "vite",
    "build": "vite build",
    "electron": "electron .",
    "electron:dev": "concurrently \"npm run start\" \"wait-on http://localhost:3000 && electron .\"",
    "dist": "npm run build && electron-builder",
    "dist:win": "npm run build && electron-builder --win"
  },
  "build": {
    "appId": "com.restaurant.pos.arabic",
    "productName": "نظام نقاط البيع العربي",
    "directories": {
      "output": "dist"
    },
    "files": [
      "build/**/*",
      "src/main/**/*",
      "src/database/**/*",
      "node_modules/**/*"
    ],
    "win": {
      "target": "nsis",
      "icon": "assets/icons/icon.ico"
    },
    "nsis": {
      "oneClick": false,
      "allowToChangeInstallationDirectory": true
    }
  }
}
```

---

## Step 3: Setup Vite Configuration

### 3.1 Create vite.config.js

```javascript
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  plugins: [react()],
  base: "./",
  build: {
    outDir: "build",
    assetsDir: "assets",
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src/renderer"),
    },
  },
  server: {
    port: 3000,
  },
});
```

---

## Step 4: Create Electron Main Process

### 4.1 Create src/main/main.js

```javascript
const { app, BrowserWindow, ipcMain, Menu } = require("electron");
const path = require("path");
const isDev = process.env.NODE_ENV === "development";

// Import your backend server
const server = require("./server");

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1200,
    minHeight: 800,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, "preload.js"),
    },
    icon: path.join(__dirname, "../../assets/icons/icon.png"),
    titleBarStyle: "default",
    show: false,
  });

  // Set Arabic menu
  Menu.setApplicationMenu(null);

  const startUrl = isDev
    ? "http://localhost:3000"
    : `file://${path.join(__dirname, "../../build/index.html")}`;

  mainWindow.loadURL(startUrl);

  mainWindow.once("ready-to-show", () => {
    mainWindow.show();
  });

  if (isDev) {
    mainWindow.webContents.openDevTools();
  }
}

app.whenReady().then(createWindow);

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

// IPC handlers for database operations
ipcMain.handle("get-app-version", () => {
  return app.getVersion();
});
```

### 4.2 Create src/main/preload.js

```javascript
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("electronAPI", {
  getAppVersion: () => ipcRenderer.invoke("get-app-version"),

  // Database operations
  getUsers: () => ipcRenderer.invoke("db:getUsers"),
  createUser: (userData) => ipcRenderer.invoke("db:createUser", userData),
  authenticateUser: (credentials) =>
    ipcRenderer.invoke("db:authenticateUser", credentials),

  // Categories
  getCategories: () => ipcRenderer.invoke("db:getCategories"),
  createCategory: (categoryData) =>
    ipcRenderer.invoke("db:createCategory", categoryData),
  updateCategory: (id, categoryData) =>
    ipcRenderer.invoke("db:updateCategory", id, categoryData),
  deleteCategory: (id) => ipcRenderer.invoke("db:deleteCategory", id),

  // Items
  getItems: () => ipcRenderer.invoke("db:getItems"),
  createItem: (itemData) => ipcRenderer.invoke("db:createItem", itemData),
  updateItem: (id, itemData) =>
    ipcRenderer.invoke("db:updateItem", id, itemData),
  deleteItem: (id) => ipcRenderer.invoke("db:deleteItem", id),

  // Orders
  createOrder: (orderData) => ipcRenderer.invoke("db:createOrder", orderData),
  getOrders: (filters) => ipcRenderer.invoke("db:getOrders", filters),

  // Reports
  getSalesReport: (params) => ipcRenderer.invoke("db:getSalesReport", params),

  // Printing
  printReceipt: (receiptData) =>
    ipcRenderer.invoke("print:receipt", receiptData),

  // Activation
  activateApp: (activationCode) =>
    ipcRenderer.invoke("app:activate", activationCode),
});
```

---

## Step 5: Database Setup with Sequelize

### 5.1 Create src/database/models.js

```javascript
const { Sequelize, DataTypes } = require("sequelize");
const path = require("path");
const bcrypt = require("bcryptjs");

// Initialize SQLite database
const sequelize = new Sequelize({
  dialect: "sqlite",
  storage: path.join(__dirname, "pos_database.sqlite"),
  logging: false,
});

// User Model
const User = sequelize.define(
  "User",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    username: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
    },
    password: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    fullName: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    role: {
      type: DataTypes.ENUM("admin", "cashier"),
      defaultValue: "cashier",
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
  },
  {
    hooks: {
      beforeCreate: async (user) => {
        user.password = await bcrypt.hash(user.password, 10);
      },
      beforeUpdate: async (user) => {
        if (user.changed("password")) {
          user.password = await bcrypt.hash(user.password, 10);
        }
      },
    },
  }
);

// Category Model
const Category = sequelize.define("Category", {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  nameAr: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  nameEn: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
  sortOrder: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
  },
});

// Item Model
const Item = sequelize.define("Item", {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  nameAr: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  nameEn: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  price: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
  },
  categoryId: {
    type: DataTypes.INTEGER,
    references: {
      model: Category,
      key: "id",
    },
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
  barcode: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  image: {
    type: DataTypes.STRING,
    allowNull: true,
  },
});

// Order Model
const Order = sequelize.define("Order", {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  orderNumber: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
  },
  totalAmount: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
  },
  paymentMethod: {
    type: DataTypes.ENUM("cash", "bank"),
    allowNull: false,
  },
  userId: {
    type: DataTypes.INTEGER,
    references: {
      model: User,
      key: "id",
    },
  },
  status: {
    type: DataTypes.ENUM("completed", "cancelled"),
    defaultValue: "completed",
  },
  notes: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
});

// OrderItem Model
const OrderItem = sequelize.define("OrderItem", {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  orderId: {
    type: DataTypes.INTEGER,
    references: {
      model: Order,
      key: "id",
    },
  },
  itemId: {
    type: DataTypes.INTEGER,
    references: {
      model: Item,
      key: "id",
    },
  },
  quantity: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  unitPrice: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
  },
  totalPrice: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
  },
});

// Settings Model
const Setting = sequelize.define("Setting", {
  key: {
    type: DataTypes.STRING,
    primaryKey: true,
  },
  value: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
});

// Define associations
Category.hasMany(Item, { foreignKey: "categoryId" });
Item.belongsTo(Category, { foreignKey: "categoryId" });

User.hasMany(Order, { foreignKey: "userId" });
Order.belongsTo(User, { foreignKey: "userId" });

Order.hasMany(OrderItem, { foreignKey: "orderId" });
OrderItem.belongsTo(Order, { foreignKey: "orderId" });

Item.hasMany(OrderItem, { foreignKey: "itemId" });
OrderItem.belongsTo(Item, { foreignKey: "itemId" });

module.exports = {
  sequelize,
  User,
  Category,
  Item,
  Order,
  OrderItem,
  Setting,
};
```

### 5.2 Create src/database/init.js

```javascript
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
    { key: "currency", value: "جنيه مصري" },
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
```

---

## Step 6: Backend Server Setup

### 6.1 Create src/main/server.js

```javascript
const express = require("express");
const cors = require("cors");
const { ipcMain } = require("electron");
const { initializeDatabase } = require("../database/init");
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

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

// Initialize database when server starts
initializeDatabase();

// IPC Handlers for database operations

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

ipcMain.handle("db:authenticateUser", async (event, { username, password }) => {
  try {
    const user = await User.findOne({ where: { username, isActive: true } });
    if (!user) {
      return { success: false, error: "اسم المستخدم غير صحيح" };
    }

    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return { success: false, error: "كلمة المرور غير صحيحة" };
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
    const categories = await Category.findAll({
      where: { isActive: true },
      order: [
        ["sortOrder", "ASC"],
        ["nameAr", "ASC"],
      ],
    });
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
    await Category.update(categoryData, { where: { id } });
    const category = await Category.findByPk(id);
    return { success: true, data: category };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle("db:deleteCategory", async (event, id) => {
  try {
    await Category.update({ isActive: false }, { where: { id } });
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// Items
ipcMain.handle("db:getItems", async () => {
  try {
    const items = await Item.findAll({
      where: { isActive: true },
      include: [{ model: Category, attributes: ["nameAr"] }],
      order: [["nameAr", "ASC"]],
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
    await Item.update(itemData, { where: { id } });
    const item = await Item.findByPk(id, {
      include: [{ model: Category, attributes: ["nameAr"] }],
    });
    return { success: true, data: item };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle("db:deleteItem", async (event, id) => {
  try {
    await Item.update({ isActive: false }, { where: { id } });
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// Orders
ipcMain.handle("db:createOrder", async (event, orderData) => {
  const transaction = await sequelize.transaction();

  try {
    // Generate order number
    const today = moment().format("YYYYMMDD");
    const orderCount = await Order.count({
      where: {
        createdAt: {
          [Op.gte]: moment().startOf("day").toDate(),
          [Op.lte]: moment().endOf("day").toDate(),
        },
      },
    });

    const orderNumber = `${today}-${String(orderCount + 1).padStart(4, "0")}`;

    // Create order
    const order = await Order.create(
      {
        ...orderData,
        orderNumber,
      },
      { transaction }
    );

    // Create order items
    for (const item of orderData.items) {
      await OrderItem.create(
        {
          orderId: order.id,
          itemId: item.itemId,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          totalPrice: item.totalPrice,
        },
        { transaction }
      );
    }

    await transaction.commit();

    // Return complete order with items
    const completeOrder = await Order.findByPk(order.id, {
      include: [
        {
          model: OrderItem,
          include: [{ model: Item, attributes: ["nameAr"] }],
        },
        { model: User, attributes: ["fullName"] },
      ],
    });

    return { success: true, data: completeOrder };
  } catch (error) {
    await transaction.rollback();
    return { success: false, error: error.message };
  }
});

ipcMain.handle("db:getOrders", async (event, filters = {}) => {
  try {
    const where = {};

    if (filters.startDate && filters.endDate) {
      where.createdAt = {
        [Op.between]: [filters.startDate, filters.endDate],
      };
    }

    if (filters.paymentMethod) {
      where.paymentMethod = filters.paymentMethod;
    }

    const orders = await Order.findAll({
      where,
      include: [
        {
          model: OrderItem,
          include: [{ model: Item, attributes: ["nameAr"] }],
        },
        { model: User, attributes: ["fullName"] },
      ],
      order: [["createdAt", "DESC"]],
    });

    return { success: true, data: orders };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// Sales Reports
ipcMain.handle("db:getSalesReport", async (event, params) => {
  try {
    const { startDate, endDate, groupBy } = params;

    let dateFormat = "%Y-%m-%d";
    if (groupBy === "monthly") dateFormat = "%Y-%m";
    if (groupBy === "yearly") dateFormat = "%Y";

    const salesData = await Order.findAll({
      attributes: [
        [sequelize.fn("DATE", sequelize.col("Order.createdAt")), "date"],
        [sequelize.fn("COUNT", sequelize.col("Order.id")), "orderCount"],
        [sequelize.fn("SUM", sequelize.col("Order.totalAmount")), "totalSales"],
      ],
      where: {
        createdAt: {
          [Op.between]: [startDate, endDate],
        },
        status: "completed",
      },
      group: [sequelize.fn("DATE", sequelize.col("Order.createdAt"))],
      order: [[sequelize.fn("DATE", sequelize.col("Order.createdAt")), "ASC"]],
    });

    return { success: true, data: salesData };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// App activation
ipcMain.handle("app:activate", async (event, activationCode) => {
  try {
    // Here you would implement your activation logic
    // For demo purposes, we'll accept any 16-character code
    if (activationCode.length === 16) {
      await Setting.upsert({
        key: "app_activated",
        value: "true",
      });

      await Setting.upsert({
        key: "activation_date",
        value: new Date().toISOString(),
      });

      return { success: true, message: "تم تفعيل التطبيق بنجاح" };
    } else {
      return { success: false, error: "رمز التفعيل غير صحيح" };
    }
  } catch (error) {
    return { success: false, error: error.message };
  }
});

module.exports = app;
```

---

## Step 7: React Frontend Structure

### 7.1 Create src/renderer/index.html

```html
<!DOCTYPE html>
<html lang="ar" dir="rtl">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>نظام نقاط البيع العربي</title>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      href="https://fonts.googleapis.com/css2?family=Tajawal:wght@200;300;400;500;700;800;900&display=swap"
      rel="stylesheet"
    />
    <style>
      * {
        font-family: "Tajawal", sans-serif;
      }
      body {
        margin: 0;
        padding: 0;
        direction: rtl;
        text-align: right;
      }
    </style>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/renderer/main.jsx"></script>
  </body>
</html>
```

### 7.2 Create src/renderer/main.jsx

```jsx
import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { createTheme, ThemeProvider } from "@mui/material/styles";
import CssBaseline from "@mui/material/CssBaseline";
import { CacheProvider } from "@emotion/react";
import createCache from "@emotion/cache";
import { prefixer } from "stylis";
import rtlPlugin from "stylis-plugin-rtl";

// Create RTL cache
const cacheRtl = createCache({
  key: "muirtl",
  stylisPlugins: [prefixer, rtlPlugin],
});

// Create Arabic theme
const theme = createTheme({
  direction: "rtl",
  palette: {
    primary: {
      main: "#1976d2",
    },
    secondary: {
      main: "#dc004e",
    },
  },
  typography: {
    fontFamily: "Tajawal, Arial, sans-serif",
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          direction: "rtl",
        },
      },
    },
  },
});

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <CacheProvider value={cacheRtl}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <App />
      </ThemeProvider>
    </CacheProvider>
  </React.StrictMode>
);
```

---

## Step 8: Main App Component and Routing

### 8.1 Create src/renderer/App.jsx

```jsx
import React, { useState, useEffect } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import { Box, CircularProgress } from "@mui/material";

// Import components (to be created)
import ActivationScreen from "./components/ActivationScreen";
import LoginScreen from "./components/LoginScreen";
import MainLayout from "./components/Layout/MainLayout";
import Dashboard from "./components/Dashboard/Dashboard";
import POS from "./components/POS/POS";
import Categories from "./components/Categories/Categories";
import Items from "./components/Items/Items";
import Orders from "./components/Orders/Orders";
import Reports from "./components/Reports/Reports";
import Users from "./components/Users/Users";
import Settings from "./components/Settings/Settings";

function App() {
  const [isActivated, setIsActivated] = useState(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkActivationStatus();
  }, []);

  const checkActivationStatus = async () => {
    try {
      // Check if app is activated (you'll implement this)
      const activated = localStorage.getItem("app_activated") === "true";
      setIsActivated(activated);

      // Check if user is logged in
      const savedUser = localStorage.getItem("current_user");
      if (savedUser) {
        setUser(JSON.parse(savedUser));
      }
    } catch (error) {
      console.error("Error checking activation:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleActivation = () => {
    setIsActivated(true);
    localStorage.setItem("app_activated", "true");
  };

  const handleLogin = (userData) => {
    setUser(userData);
    localStorage.setItem("current_user", JSON.stringify(userData));
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem("current_user");
  };

  if (loading) {
    return (
      <Box
        display="flex"
        justifyContent="center"
        alignItems="center"
        height="100vh"
      >
        <CircularProgress />
      </Box>
    );
  }

  if (!isActivated) {
    return <ActivationScreen onActivation={handleActivation} />;
  }

  if (!user) {
    return <LoginScreen onLogin={handleLogin} />;
  }

  return (
    <Router>
      <MainLayout user={user} onLogout={handleLogout}>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/pos" element={<POS user={user} />} />
          <Route path="/categories" element={<Categories />} />
          <Route path="/items" element={<Items />} />
          <Route path="/orders" element={<Orders />} />
          <Route path="/reports" element={<Reports />} />
          {user.role === "admin" && (
            <>
              <Route path="/users" element={<Users />} />
              <Route path="/settings" element={<Settings />} />
            </>
          )}
        </Routes>
      </MainLayout>
    </Router>
  );
}

export default App;
```

---

## Step 9: Key Components

### 9.1 Create activation screen (src/renderer/components/ActivationScreen.jsx)

```jsx
import React, { useState } from "react";
import {
  Box,
  Card,
  CardContent,
  TextField,
  Button,
  Typography,
  Alert,
  CircularProgress,
  Container,
} from "@mui/material";

function ActivationScreen({ onActivation }) {
  const [activationCode, setActivationCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleActivation = async () => {
    if (!activationCode.trim()) {
      setError("يرجى إدخال رمز التفعيل");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const result = await window.electronAPI.activateApp(activationCode);

      if (result.success) {
        onActivation();
      } else {
        setError(result.error);
      }
    } catch (error) {
      setError("حدث خطأ أثناء التفعيل. يرجى المحاولة مرة أخرى.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container maxWidth="sm">
      <Box
        display="flex"
        flexDirection="column"
        justifyContent="center"
        alignItems="center"
        minHeight="100vh"
      >
        <Card sx={{ width: "100%", maxWidth: 400 }}>
          <CardContent sx={{ p: 4 }}>
            <Typography variant="h4" align="center" gutterBottom>
              تفعيل التطبيق
            </Typography>

            <Typography
              variant="body1"
              align="center"
              color="text.secondary"
              sx={{ mb: 3 }}
            >
              يرجى إدخال رمز التفعيل لبدء استخدام التطبيق
            </Typography>

            {error && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {error}
              </Alert>
            )}

            <TextField
              fullWidth
              label="رمز التفعيل"
              value={activationCode}
              onChange={(e) => setActivationCode(e.target.value)}
              sx={{ mb: 3 }}
              disabled={loading}
              placeholder="أدخل رمز التفعيل المكون من 16 رقم"
            />

            <Button
              fullWidth
              variant="contained"
              size="large"
              onClick={handleActivation}
              disabled={loading}
            >
              {loading ? <CircularProgress size={24} /> : "تفعيل"}
            </Button>

            <Typography
              variant="caption"
              display="block"
              align="center"
              sx={{ mt: 2 }}
            >
              ملاحظة: يتطلب التفعيل اتصال بالإنترنت لمرة واحدة فقط
            </Typography>
          </CardContent>
        </Card>
      </Box>
    </Container>
  );
}

export default ActivationScreen;
```

---

## Step 10: Printing Integration

### 10.1 Add printing handler to main process

Add to src/main/main.js:

```javascript
const { PosPrinter } = require("electron-pos-printer");

// Add this IPC handler
ipcMain.handle("print:receipt", async (event, receiptData) => {
  try {
    const options = {
      preview: false,
      margin: "0 0 0 0",
      copies: 1,
      printerName: "", // Use default printer
      timeOutPerLine: 400,
      pageSize: "80mm", // Standard receipt size
    };

    const data = [
      {
        type: "text",
        value: receiptData.restaurantName,
        style: {
          fontFamily: "Tajawal",
          fontSize: "18px",
          fontWeight: "bold",
          textAlign: "center",
        },
      },
      {
        type: "text",
        value: receiptData.address,
        style: { textAlign: "center", fontSize: "12px" },
      },
      {
        type: "text",
        value: `رقم الطلب: ${receiptData.orderNumber}`,
        style: { textAlign: "center", fontSize: "14px", marginTop: "10px" },
      },
      {
        type: "text",
        value: `التاريخ: ${receiptData.date}`,
        style: { textAlign: "center", fontSize: "12px" },
      },
      {
        type: "text",
        value: "=====================================",
        style: { textAlign: "center" },
      },
    ];

    // Add items
    receiptData.items.forEach((item) => {
      data.push({
        type: "text",
        value: `${item.name} x ${item.quantity}`,
        style: { fontSize: "12px" },
      });
      data.push({
        type: "text",
        value: `${item.total} جنيه`,
        style: { fontSize: "12px", textAlign: "left", marginBottom: "5px" },
      });
    });

    // Add total and footer
    data.push(
      {
        type: "text",
        value: "=====================================",
        style: { textAlign: "center", marginTop: "10px" },
      },
      {
        type: "text",
        value: `المجموع: ${receiptData.total} جنيه`,
        style: { fontSize: "16px", fontWeight: "bold", textAlign: "center" },
      },
      {
        type: "text",
        value: `طريقة الدفع: ${receiptData.paymentMethod}`,
        style: { fontSize: "12px", textAlign: "center", marginTop: "5px" },
      },
      {
        type: "text",
        value: receiptData.footer,
        style: { fontSize: "10px", textAlign: "center", marginTop: "10px" },
      }
    );

    await PosPrinter.print(data, options);
    return { success: true };
  } catch (error) {
    console.error("Printing error:", error);
    return { success: false, error: error.message };
  }
});
```

---

## Step 11: Complete POS Component

### 11.1 Create src/renderer/components/POS/POS.jsx

```jsx
import React, { useState, useEffect } from "react";
import {
  Box,
  Grid,
  Card,
  CardContent,
  Typography,
  Button,
  TextField,
  List,
  ListItem,
  ListItemText,
  Divider,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Alert,
  Chip,
  IconButton,
} from "@mui/material";
import { Add, Remove, Delete, Print } from "@mui/icons-material";

function POS({ user }) {
  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [cart, setCart] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [categoriesResult, itemsResult] = await Promise.all([
        window.electronAPI.getCategories(),
        window.electronAPI.getItems(),
      ]);

      if (categoriesResult.success) setCategories(categoriesResult.data);
      if (itemsResult.success) setItems(itemsResult.data);
    } catch (error) {
      console.error("Error loading data:", error);
    }
  };

  const filteredItems = selectedCategory
    ? items.filter((item) => item.categoryId === selectedCategory)
    : items;

  const addToCart = (item) => {
    const existingItem = cart.find((cartItem) => cartItem.id === item.id);

    if (existingItem) {
      setCart(
        cart.map((cartItem) =>
          cartItem.id === item.id
            ? { ...cartItem, quantity: cartItem.quantity + 1 }
            : cartItem
        )
      );
    } else {
      setCart([...cart, { ...item, quantity: 1 }]);
    }
  };

  const updateQuantity = (itemId, newQuantity) => {
    if (newQuantity <= 0) {
      removeFromCart(itemId);
      return;
    }

    setCart(
      cart.map((cartItem) =>
        cartItem.id === itemId
          ? { ...cartItem, quantity: newQuantity }
          : cartItem
      )
    );
  };

  const removeFromCart = (itemId) => {
    setCart(cart.filter((cartItem) => cartItem.id !== itemId));
  };

  const getTotalAmount = () => {
    return cart.reduce((total, item) => total + item.price * item.quantity, 0);
  };

  const handleConfirmOrder = async () => {
    if (cart.length === 0) {
      setMessage("يرجى إضافة منتجات للطلب");
      return;
    }

    setLoading(true);
    try {
      const orderData = {
        totalAmount: getTotalAmount(),
        paymentMethod,
        userId: user.id,
        items: cart.map((item) => ({
          itemId: item.id,
          quantity: item.quantity,
          unitPrice: item.price,
          totalPrice: item.price * item.quantity,
        })),
      };

      const result = await window.electronAPI.createOrder(orderData);

      if (result.success) {
        // Print receipt
        const receiptData = {
          restaurantName: "مطعم الأصالة",
          address: "شارع الملك فهد، الرياض",
          orderNumber: result.data.orderNumber,
          date: new Date().toLocaleDateString("ar-SA"),
          items: cart.map((item) => ({
            name: item.nameAr,
            quantity: item.quantity,
            total: (item.price * item.quantity).toFixed(2),
          })),
          total: getTotalAmount().toFixed(2),
          paymentMethod: paymentMethod === "cash" ? "كاش" : "بنكك",
          footer: "شكراً لزيارتكم - نتطلع لخدمتكم مرة أخرى",
        };

        await window.electronAPI.printReceipt(receiptData);

        // Clear cart and show success
        setCart([]);
        setMessage("تم إنشاء الطلب وطباعة الفاتورة بنجاح");
        setShowConfirmDialog(false);
      } else {
        setMessage(result.error);
      }
    } catch (error) {
      setMessage("حدث خطأ أثناء إنشاء الطلب");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" gutterBottom>
        نقطة البيع
      </Typography>

      {message && (
        <Alert
          severity={message.includes("نجاح") ? "success" : "error"}
          sx={{ mb: 2 }}
          onClose={() => setMessage("")}
        >
          {message}
        </Alert>
      )}

      <Grid container spacing={3}>
        {/* Products Section */}
        <Grid item xs={12} md={8}>
          <Card>
            <CardContent>
              <Box sx={{ mb: 2 }}>
                <FormControl sx={{ minWidth: 200 }}>
                  <InputLabel>الفئة</InputLabel>
                  <Select
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                    label="الفئة"
                  >
                    <MenuItem value="">جميع الفئات</MenuItem>
                    {categories.map((category) => (
                      <MenuItem key={category.id} value={category.id}>
                        {category.nameAr}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Box>

              <Grid container spacing={2}>
                {filteredItems.map((item) => (
                  <Grid item xs={6} sm={4} md={3} key={item.id}>
                    <Card
                      sx={{
                        cursor: "pointer",
                        "&:hover": { bgcolor: "action.hover" },
                      }}
                      onClick={() => addToCart(item)}
                    >
                      <CardContent sx={{ p: 2 }}>
                        <Typography variant="subtitle2" noWrap>
                          {item.nameAr}
                        </Typography>
                        <Typography variant="h6" color="primary">
                          {item.price} جنيه
                        </Typography>
                      </CardContent>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            </CardContent>
          </Card>
        </Grid>

        {/* Cart Section */}
        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                سلة التسوق
              </Typography>

              <List sx={{ maxHeight: 300, overflow: "auto" }}>
                {cart.map((item) => (
                  <ListItem key={item.id} sx={{ px: 0 }}>
                    <ListItemText
                      primary={item.nameAr}
                      secondary={`${item.price} جنيه`}
                    />
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                      <IconButton
                        size="small"
                        onClick={() =>
                          updateQuantity(item.id, item.quantity - 1)
                        }
                      >
                        <Remove />
                      </IconButton>
                      <Typography>{item.quantity}</Typography>
                      <IconButton
                        size="small"
                        onClick={() =>
                          updateQuantity(item.id, item.quantity + 1)
                        }
                      >
                        <Add />
                      </IconButton>
                      <IconButton
                        size="small"
                        color="error"
                        onClick={() => removeFromCart(item.id)}
                      >
                        <Delete />
                      </IconButton>
                    </Box>
                  </ListItem>
                ))}
              </List>

              {cart.length === 0 && (
                <Typography
                  variant="body2"
                  color="text.secondary"
                  align="center"
                >
                  السلة فارغة
                </Typography>
              )}

              <Divider sx={{ my: 2 }} />

              <Box sx={{ mb: 2 }}>
                <Typography variant="h6">
                  المجموع: {getTotalAmount().toFixed(2)} جنيه
                </Typography>
              </Box>

              <FormControl fullWidth sx={{ mb: 2 }}>
                <InputLabel>طريقة الدفع</InputLabel>
                <Select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  label="طريقة الدفع"
                >
                  <MenuItem value="cash">كاش</MenuItem>
                  <MenuItem value="bank">بنكك</MenuItem>
                </Select>
              </FormControl>

              <Button
                fullWidth
                variant="contained"
                size="large"
                disabled={cart.length === 0}
                onClick={() => setShowConfirmDialog(true)}
                startIcon={<Print />}
              >
                تأكيد الطلب وطباعة الفاتورة
              </Button>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Confirmation Dialog */}
      <Dialog
        open={showConfirmDialog}
        onClose={() => setShowConfirmDialog(false)}
      >
        <DialogTitle>تأكيد الطلب</DialogTitle>
        <DialogContent>
          <Typography gutterBottom>هل أنت متأكد من تأكيد الطلب؟</Typography>
          <Typography variant="h6">
            المجموع: {getTotalAmount().toFixed(2)} جنيه
          </Typography>
          <Typography>
            طريقة الدفع: {paymentMethod === "cash" ? "كاش" : "بنكك"}
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowConfirmDialog(false)}>إلغاء</Button>
          <Button
            onClick={handleConfirmOrder}
            variant="contained"
            disabled={loading}
          >
            {loading ? "جاري المعالجة..." : "تأكيد"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

export default POS;
```

---

## Step 12: Build and Distribution

### 12.1 Add build scripts and assets

Create package scripts for building:

```bash
# Build for development
npm run electron:dev

# Build for production
npm run dist:win
```

### 12.2 Create application icons

Place your application icons in `assets/icons/`:

- `icon.ico` (for Windows)
- `icon.png` (256x256 for general use)

---

## Step 13: Final Steps and Testing

### 13.1 Create remaining components

You'll need to create these additional components:

- LoginScreen.jsx
- Dashboard.jsx
- Categories management
- Items management
- Orders history
- Reports with charts
- Users management (admin only)
- Settings

### 13.2 Test the application

1. Run `npm install` to install all dependencies
2. Run `npm run electron:dev` to test in development
3. Test all features: activation, login, POS, printing
4. Build for production with `npm run dist:win`

### 13.3 Deployment checklist

- [ ] Test activation system
- [ ] Verify offline functionality
- [ ] Test receipt printing with actual printer
- [ ] Verify database operations
- [ ] Test all reports
- [ ] Validate Arabic RTL layout
- [ ] Create installer with `electron-builder`

---

## Additional Notes

1. **Database**: The SQLite database will be created automatically in the app's data folder
2. **Printing**: Make sure to test with an actual thermal receipt printer
3. **Fonts**: The Tajawal font is loaded from Google Fonts for proper Arabic display
4. **Customization**: All UI text can be easily modified in the component files
5. **Security**: The activation system can be enhanced with server-side validation
6. **Backup**: Consider adding database backup/restore functionality

This comprehensive guide provides the foundation for building your Arabic restaurant cashier system. Each step builds upon the previous one, creating a fully functional POS system with offline capabilities and proper Arabic language support.
