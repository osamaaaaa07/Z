import { Router } from "express";
import { Notification, User } from "./models/index.js";
import { paginate, check } from "./http.js";

export async function notify(req, recipient, type, tweet, comment) {
  if (req.user._id.equals(recipient)) return;
  const note = await Notification.create({ recipient, actor: req.user.id, type, tweet, comment });
  const onlineAlerts = await User.exists({ _id: recipient, vacationMode: false });
  if (onlineAlerts) req.app.get("io").to(String(recipient)).emit("notification:new", note);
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
