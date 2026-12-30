import mongoose from "mongoose";

export async function connectDB(uri = process.env.MONGODB_URI) {
  if (!uri) {
    throw new Error("MONGODB_URI is missing. Check your server/.env file.");
  }

  await mongoose.connect(uri, {
    ...(process.env.MONGODB_DB_NAME && { dbName: process.env.MONGODB_DB_NAME }),
    serverSelectionTimeoutMS: 10_000,
  });

  console.log(`MongoDB connected: ${mongoose.connection.name}`);
  return mongoose.connection;
}
