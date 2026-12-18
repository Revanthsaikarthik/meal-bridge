
require("dotenv").config();
const mongoose = require("mongoose");

async function checkUsers() {
  try {
    const uri = process.env.MONGO_URL || process.env.MONGO_URI;

    if (!uri) {
      throw new Error("MongoDB URL missing from .env");
    }

    await mongoose.connect(uri);
    console.log("MongoDB connected!");

    const users = await mongoose.connection
      .collection("users")
      .find({}, {
        projection: { name: 1, email: 1, role: 1, isAdmin: 1 }
      })
      .toArray();

    console.log("Registered users:");
    console.log(JSON.stringify(users, null, 2));
  } catch (error) {
    console.error("Error:", error.message);
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  }
}

checkUsers();
