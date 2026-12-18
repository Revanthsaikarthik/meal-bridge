const mongoose = require("mongoose");
const colors = require("colors");

const connectDB = async () => {
  const mongoUrl = process.env.MONGO_URL || process.env.MONGO_URI;

  if (!mongoUrl) {
    console.error(
      "MongoDB connection failed: MONGO_URL is missing. Add it to the .env file in the project root."
        .bgRed.white
    );
    process.exit(1);
  }

  try {
    await mongoose.connect(mongoUrl);
    console.log(`MongoDB connected: ${mongoose.connection.host}`.bgGreen.white);
  } catch (error) {
    console.error(`MongoDB connection failed: ${error.message}`.bgRed.white);
    process.exit(1);
  }
};

module.exports = connectDB;
