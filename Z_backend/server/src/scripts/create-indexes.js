import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import { models } from "../models/index.js";

try {
  await connectDB();

  for (const Model of models) {
    await Model.createIndexes();
    console.log(`Indexes created/verified: ${Model.collection.collectionName}`);
  }

  console.log("Database collections and indexes are ready.");
} catch (error) {
  console.error("Index setup failed:", error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
