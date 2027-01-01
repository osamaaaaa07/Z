import { Router } from "express";
import { User, Follow, Notification } from "./models/index.js";
import { check, paginate, text } from "./http.js";
import { image, saveWithImage } from "./images.js";
import { notify } from "./notifications.js";
import { deleteAccount } from "./deletion.js";

export const users = Router();
export const admin = Router();
const publicFields = "username name bio avatarUrl role createdAt";

export async function findUser(username) {
  const user = await User.findOne({ username }).select(publicFields);
  check(user, 404, "Utilisateur introuvable.");
  return user;
}

users.get("/", async (req, res) => {
  const query = User.find().select(publicFields).sort({ _id: -1 });
  const people = await paginate(query, req.query).lean();
  const links = await Follow.find({ follower: { $in: people.map(u => u._id) } });
  res.json(people.map(user => ({
    ...user,
    following: links.filter(link => link.follower.equals(user._id)).map(link => link.following)
  })));
});

users.put("/me", image, async (req, res) => {
  if (req.body?.bio !== undefined) req.user.bio = text(req.body.bio);
  if (req.body?.name !== undefined) req.user.name = text(req.body.name);
  await saveWithImage(req.user, "avatarUrl", req);
  res.json(req.user);
});

users.put("/me/vacation-mode", async (req, res) => {
  check(typeof req.body?.vacationMode === "boolean", 400, "Booléen attendu.");
  req.user.vacationMode = req.body.vacationMode;
  await req.user.save();
  res.json(req.user);
});

users.get("/:username", async (req, res) => {
  res.json(await findUser(req.params.username));
});

users.get("/:username/followers", async (req, res) => {
  const user = await findUser(req.params.username);
  const ids = await Follow.find({ following: user.id }).distinct("follower");
  res.json(await paginate(User.find({ _id: { $in: ids } }).select(publicFields), req.query));
});

users.get("/:username/following", async (req, res) => {
  const user = await findUser(req.params.username);
  const ids = await Follow.find({ follower: user.id }).distinct("following");
  res.json(await paginate(User.find({ _id: { $in: ids } }).select(publicFields), req.query));
});

users.post("/:username/follow", async (req, res) => {
  const target = await findUser(req.params.username);
  check(target.id !== req.user.id, 400, "Impossible de se suivre soi-même.");
  const follow = await Follow.create({ follower: req.user.id, following: target.id });
  await notify(req, target.id, "FOLLOW");
  res.status(201).json(follow);
});

users.delete("/:username/follow", async (req, res) => {
  const target = await findUser(req.params.username);
  await Follow.deleteOne({ follower: req.user.id, following: target.id });
  await Notification.deleteMany({ actor: req.user.id, recipient: target.id, type: "FOLLOW" });
  res.sendStatus(204);
});

admin.use((req, res, next) => {
  check(req.user.role === "ADMIN", 403, "Accès réservé aux administrateurs.");
  next();
});

admin.get("/users", async (req, res) => {
  res.json(await paginate(User.find().sort({ _id: -1 }), req.query));
});

admin.param("id", async (req, res, next, id) => {
  req.target = await User.findById(id);
  check(req.target, 404, "Compte introuvable.");
  check(req.target.id !== req.user.id, 403, "Action interdite sur votre propre compte.");
  next();
});

admin.put("/users/:id/role", async (req, res) => {
  check(["USER", "ADMIN"].includes(req.body?.role), 400, "Rôle invalide.");
  req.target.role = req.body.role;
  await req.target.save();
  res.json(req.target);
});

admin.delete("/users/:id", async (req, res) => {
  await deleteAccount(req.target);
  req.app.get("io").in(req.target.id).disconnectSockets();
  res.sendStatus(204);
});
