const { app, BrowserWindow, ipcMain, Menu } = require("electron");
const path = require("path");
const isDev = process.env.NODE_ENV === "development" || !app.isPackaged;
const { PosPrinter } = require("electron-pos-printer");
const { setupIpcHandlers } = require("./ipcHandlers");

// Start backend server in production
let backendServer;
if (!isDev) {
  const express = require("express");
  const cors = require("cors");
  const backendApp = express();

  backendApp.use(cors());
  backendApp.use(express.json());

  // Import and use backend routes
  const indexRoutes = require("../backend/routes/index");
  backendApp.use("/api", indexRoutes);

  // Start server on port 5000
  backendServer = backendApp.listen(3001, () => {
    console.log("Backend server started on port 5000 for production");
  });
}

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

  console.log("isDev:", isDev);
  console.log("startUrl:", startUrl);
  console.log("NODE_ENV:", process.env.NODE_ENV);
  console.log("app.isPackaged:", app.isPackaged);

  mainWindow.loadURL(startUrl);

  // Add error handling
  mainWindow.webContents.on(
    "did-fail-load",
    (event, errorCode, errorDescription, validatedURL) => {
      console.error(
        "Failed to load:",
        errorCode,
        errorDescription,
        validatedURL
      );
    }
  );

  mainWindow.webContents.on("did-finish-load", () => {
    console.log("Window finished loading");
  });

  // Log console messages from renderer
  mainWindow.webContents.on(
    "console-message",
    (event, level, message, line, sourceId) => {
      console.log(`Console ${level}: ${message} at ${sourceId}:${line}`);
    }
  );

  mainWindow.once("ready-to-show", () => {
    mainWindow.show();
  });

  if (isDev) {
    mainWindow.webContents.openDevTools();
  }
}

app.whenReady().then(() => {
  createWindow();
  setupIpcHandlers(ipcMain);
});

app.on("window-all-closed", () => {
  // Close backend server in production
  if (backendServer) {
    backendServer.close();
  }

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

// Printing handler
ipcMain.handle("print:receipt", async (event, receiptData) => {
  try {
    const options = {
      preview: false,
      margin: "0 0 0 0",
      copies: 1,
      printerName: "", // Use default printer
      silent: true, // Allow printing without specifying printer name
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
        value: `${receiptData.orderNumber}`,
        style: { textAlign: "center", fontSize: "14px", marginTop: "10px" },
      },
      {
        type: "text",
        value: `${receiptData.date}`,
        style: { textAlign: "center", fontSize: "12px" },
      },
      {
        type: "text",
        value: "=====================================",
        style: { textAlign: "center" },
      },
    ];

    // Add items in table format
    data.push({
      type: "table",
      style: { border: "1px solid #ddd" },
      tableHeader: ["السعر", "الكمية", "الصنف"],
      tableBody: receiptData.items.map((item) => [
        `${item.total}`,
        item.quantity.toString(),
        item.name,
      ]),

      // list of columns to be rendered in the table footer
      tableFooter: [receiptData.total],
      // custom style for the table header
      tableHeaderStyle: {
        backgroundColor: "#000",
        color: "white",
        border: "2px solid #ddd",
      },
      // custom style for the table body
      tableBodyStyle: { border: "0.5px solid #ddd" },
      // custom style for the table footer
      tableFooterStyle: { backgroundColor: "#000", color: "white" },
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
