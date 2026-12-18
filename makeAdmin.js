
require("dotenv").config();
const mongoose = require("mongoose");

async function makeAdmin() {
  try {
    const uri = process.env.MONGO_URL || process.env.MONGO_URI;
    if (!uri) throw new Error("MongoDB URL missing from .env");

    await mongoose.connect(uri);

    const email = "karthikmanthena18@gmail.com";

    const result = await mongoose.connection
      .collection("users")
      .updateOne(
        { email: email },
        { $set: { isAdmin: true } }
      );

    if (result.matchedCount === 0) {
      console.log("No user found with that email.");
    } else {
      console.log("Admin status updated:", result.modifiedCount === 1);
    }
  } catch (error) {
    console.error("Error:", error.message);
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  }
}

makeAdmin();
