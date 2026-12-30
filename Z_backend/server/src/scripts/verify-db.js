import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";

try {
  await connectDB();
  const db = mongoose.connection.db;
  const collections = await db.listCollections({}, { nameOnly: true }).toArray();

  console.log("\nCollections:");
  for (const { name } of collections) {
    console.log(`\n- ${name}`);
    const indexes = await db.collection(name).indexes();
    for (const index of indexes) console.log(`    index: ${index.name}`);
  }
} catch (error) {
  console.error("Database verification failed:", error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
