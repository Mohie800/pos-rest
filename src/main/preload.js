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

  // Settings
  getSettings: () => ipcRenderer.invoke("db:getSettings"),
  updateSettings: (settingsData) =>
    ipcRenderer.invoke("db:updateSettings", settingsData),

  // Printing
  printReceipt: (receiptData) =>
    ipcRenderer.invoke("print:receipt", receiptData),

  // Activation
  activateApp: (activationCode) =>
    ipcRenderer.invoke("app:activate", activationCode),

  // check activation status
  checkActivation: () => ipcRenderer.invoke("app:isActivated"),
});
