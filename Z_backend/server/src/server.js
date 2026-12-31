import "dotenv/config";
import http from "node:http";
import { fileURLToPath } from "node:url";
import { access } from "node:fs/promises";
import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import { Server as SocketIOServer } from "socket.io";
import { connectDB } from "./config/db.js";
import { models } from "./models/index.js";
import { auth, requireUser, identify } from "./auth.js";
import { users, admin } from "./users.js";
import { tweets } from "./tweets.js";
import { notifications, watchNotifications } from "./notifications.js";
import { spotify } from "./spotify.js";
import { directory, serveImage } from "./images.js";
import { handleError } from "./http.js";

const app = express();
const frontend = fileURLToPath(new URL("../../../Z_frontend/dist/", import.meta.url));
const serveSite = process.env.NODE_ENV === "production";
const railwayUrl = process.env.RAILWAY_PUBLIC_DOMAIN && "https://" + process.env.RAILWAY_PUBLIC_DOMAIN;
const vercelOrigins = [process.env.VERCEL_URL, process.env.VERCEL_PROJECT_PRODUCTION_URL]
  .filter(Boolean).map(domain => "https://" + domain).join(",");
const allowedOrigins = (process.env.CLIENT_URL || vercelOrigins || railwayUrl || process.env.RENDER_EXTERNAL_URL || "http://127.0.0.1:5173")
  .split(",")
  .map((origin) => origin.trim());

app.disable("x-powered-by");
if (process.env.RENDER === "true" || process.env.RAILWAY_SERVICE_ID || process.env.TRUST_PROXY_HOPS === "1") {
  app.set("trust proxy", 1);
}
app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use(express.json({ limit: "32kb" }));

app.get("/health", (_req, res) => {
  const ready = mongoose.connection.readyState === 1;
  res.status(ready ? 200 : 503).json({
    status: ready ? "ok" : "unavailable",
    database: ready ? "connected" : "disconnected",
  });
});

export const httpServer = http.createServer(app);
export const io = new SocketIOServer(httpServer, {
  cors: { origin: allowedOrigins, credentials: true },
});

app.set("io", io);
app.use("/uploads", express.static(directory));
app.get("/uploads/:name", serveImage);
app.use("/api/auth", auth);
app.use("/api", requireUser);
app.use("/api/users", users);
app.use("/api", tweets);
app.use("/api/notifications", notifications);
app.use("/api/admin", admin);
app.use("/api/spotify", spotify);
if (serveSite) {
  app.use(express.static(frontend));
  app.get("/spotify/callback", (_req, res) => res.sendFile("index.html", { root: frontend }));
}
app.use((req, res) => res.status(404).json({ message: "Route introuvable." }));
app.use(handleError);

io.use(async (socket, next) => {
  try {
    const { user, expires } = await identify(socket.handshake.auth.token);
    socket.data = { id: user.id, expires };
    next();
  } catch {
    next(new Error("Connexion refusée."));
  }
});

io.on("connection", (socket) => {
  socket.join(socket.data.id);
  const timer = setTimeout(() => socket.disconnect(), socket.data.expires * 1000 - Date.now());
  socket.on("disconnect", () => clearTimeout(timer));
});

const streamController = new AbortController();
try {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error("JWT_SECRET doit contenir au moins 32 caractères.");
  }
  if (serveSite) await access(frontend + "index.html");
  await connectDB();
  for (const model of models) await model.createIndexes();
  if (process.env.NOTIFICATION_CHANGE_STREAM === "1") {
    watchNotifications(io, streamController.signal).catch(error => {
      console.error("Notification stream stopped:", error.code || error.name);
    });
  }
  const port = Number(process.env.PORT || 5000);
  httpServer.listen(port, process.env.HOST || "127.0.0.1", () => {
    console.log(`API listening on port ${httpServer.address().port}`);
  });
} catch (error) {
  console.error("Server startup failed:", serveSite ? (error.code || error.name) : error.message);
  process.exit(1);
}

async function shutdown() {
  console.log("Shutting down...");
  streamController.abort();
  io.close();
  httpServer.close();
  await mongoose.disconnect();
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
