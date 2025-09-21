const { app, BrowserWindow, ipcMain, Menu } = require("electron");
const path = require("path");
const isDev = process.env.NODE_ENV === "development" || !app.isPackaged;
const { PosPrinter } = require("electron-pos-printer");
const { setupIpcHandlers } = require("./ipcHandlers");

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
