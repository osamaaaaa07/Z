import { Router } from "express";
import { setTimeout as delay } from "node:timers/promises";
import { Notification, User } from "./models/index.js";
import { paginate, check } from "./http.js";

export async function notify(req, recipient, type, tweet, comment) {
  if (req.user._id.equals(recipient)) return;
  const note = await Notification.create({ recipient, actor: req.user.id, type, tweet, comment });
  if (process.env.NOTIFICATION_CHANGE_STREAM === "1") return;
  await emitNotification(req.app.get("io"), note);
}

async function emitNotification(io, note) {
  const recipient = String(note.recipient);
  if (!io.sockets.adapter.rooms.has(recipient)) return;
  const onlineAlerts = await User.exists({ _id: recipient, vacationMode: false });
  if (onlineAlerts) io.to(recipient).emit("notification:new", note);
}

// Chaque instance reçoit les insertions et prévient les clients qui lui sont connectés.
export async function watchNotifications(io, signal) {
  let retryMs = 1000;
  while (!signal.aborted) {
    try {
      const changes = Notification.collection.watch([{ $match: { operationType: "insert" } }], { signal });
      try {
        for await (const change of changes) {
          retryMs = 1000;
          await emitNotification(io, change.fullDocument);
        }
      } finally {
        await changes.close();
      }
    } catch (error) {
      if (signal.aborted) return;
      console.error("Notification stream interrupted:", error.code || error.name);
    }
    if (signal.aborted) return;
    try {
      await delay(retryMs, undefined, { signal });
    } catch (error) {
      if (signal.aborted) return;
      throw error;
    }
    retryMs = Math.min(retryMs * 2, 30000);
  }
}

export const notifications = Router();

notifications.get("/", async (req, res) => {
  const query = Notification.find({ recipient: req.user.id }).sort({ _id: -1 });
  res.json(await paginate(query, req.query));
});

notifications.put("/read-all", async (req, res) => {
  await Notification.updateMany({ recipient: req.user.id }, { isRead: true });
  res.sendStatus(204);
});

notifications.put("/:id/read", async (req, res) => {
  const note = await Notification.findOneAndUpdate(
    { _id: req.params.id, recipient: req.user.id }, { isRead: true }, { returnDocument: "after" }
  );
  check(note, 404, "Notification introuvable.");
  res.json(note);
});
