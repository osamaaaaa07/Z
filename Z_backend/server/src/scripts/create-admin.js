import "dotenv/config";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import { User } from "../models/index.js";

try {
  const username = process.env.ADMIN_USERNAME?.trim().toLowerCase();
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (!username || !email || !password) {
    throw new Error("Set ADMIN_USERNAME, ADMIN_EMAIL and ADMIN_PASSWORD before running this script.");
  }
  if (!/^[a-z0-9_]{3,30}$/.test(username) || password.length < 12 || bcrypt.truncates(password)) {
    throw new Error("Use a valid username and an admin password of at least 12 characters, up to 72 bytes.");
  }

  await connectDB();
  const existing = await User.findOne({ $or: [{ username }, { email }] });
  if (existing) {
    throw new Error("An account with this username or email already exists. No account was changed.");
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const admin = await User.create({ username, email, passwordHash, role: "ADMIN" });
  console.log(`Admin created: ${admin.username} (${admin._id})`);
} catch (error) {
  console.error("Admin creation failed:", error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
