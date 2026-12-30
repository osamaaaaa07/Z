import mongoose from "mongoose";
import { randomBytes } from "node:crypto";
import { once } from "node:events";

// Toujours utiliser une nouvelle base locale indépendante du .env.
const name = "z_test_" + randomBytes(10).toString("hex");
process.env.MONGODB_URI = "mongodb://127.0.0.1:27017/" + name;
process.env.MONGODB_DB_NAME = name;
process.env.JWT_SECRET = randomBytes(32).toString("hex");
process.env.SPOTIFY_KEY = randomBytes(32).toString("hex");
process.env.SPOTIFY_CLIENT_ID = "";
process.env.SPOTIFY_CLIENT_SECRET = "secret-test";
process.env.SPOTIFY_REDIRECT_URI = "http://127.0.0.1:5173/spotify/callback";
process.env.PORT = "0";
process.env.HOST = "127.0.0.1";

const { httpServer, io } = await import("../src/server.js");
if (!httpServer.listening) await once(httpServer, "listening");
export const url = "http://127.0.0.1:" + httpServer.address().port;

export async function cleanup() {
  await io.close();
  if (mongoose.connection.name === name) await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
}
