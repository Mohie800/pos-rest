const express = require("express");
const cors = require("cors");
const { initializeDatabase } = require("../database/init");

// Import route modules
const apiRoutes = require("./routes");

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

// Initialize database when server starts
initializeDatabase();

// Basic health check endpoint
app.get("/health", (req, res) => {
  res.json({ status: "OK", message: "Backend server is running" });
});

// API Routes
app.use("/api", apiRoutes);

app.listen(PORT, () => {
  console.log(`Backend server running on port ${PORT}`);
});

module.exports = app;
