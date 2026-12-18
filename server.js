const dotenv = require("dotenv");
dotenv.config();

const express = require("express");
const colors = require("colors");
const morgan = require("morgan");
const connectDB = require("./config/db");
const path = require("path");

// MongoDB connection
connectDB();

// express app
const app = express();
app.use(express.json());
app.use(morgan("dev"));

// routes
app.use("/api/v1/user", require("./routes/userRoutes"));
app.use("/api/v1/admin", require("./routes/adminRoutes"));
app.use("/api/v1/ngo", require("./routes/ngoRoutes"));
app.use("/api/v1/food-donation", require("./routes/foodDonationRoutes"));
app.use("/api/v1/chat", require("./routes/chatRoutes"));
app.use("/api/v1/rewards", require("./routes/rewardRoutes"));
app.use("/api/v1/funds", require("./routes/fundRoutes"));

// Serve uploaded images from /public/images
app.use("/images", express.static(path.join(__dirname, "public", "images")));

// Serve React frontend (for Render deployment)
if (process.env.NODE_ENV === "production") {
  app.use(express.static(path.join(__dirname, "client", "build")));

  app.get("*", (req, res) =>
    res.sendFile(path.resolve(__dirname, "client", "build", "index.html"))
  );
} else {
  app.get("/", (req, res) => {
    res.send("API is running...");
  });
}

const PORT = process.env.PORT || 8080;

app.listen(PORT, () => {
  console.log(
    `✅ Server running in ${process.env.NODE_ENV || "development"} mode on port ${PORT}`
      .bgCyan.white
  );
});
