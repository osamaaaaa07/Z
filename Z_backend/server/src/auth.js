import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { User } from "./models/index.js";
import { check, text } from "./http.js";

export const auth = Router();

function session(user) {
  const token = jwt.sign({ sub: user.id }, process.env.JWT_SECRET, { expiresIn: "1d" });
  return { token, username: user.username };
}

// On relit le rôle à chaque requête pour appliquer immédiatement la modération.
export async function identify(token) {
  let claims;
  try {
    claims = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });
  } catch {
    check(false, 401, "Veuillez vous reconnecter.");
  }
  const user = await User.findById(claims.sub).select("+bookmarks");
  check(user, 401, "Compte introuvable.");
  return { user, expires: claims.exp };
}

export async function requireUser(req, res, next) {
  const token = req.get("Authorization")?.match(/^Bearer (.+)$/)?.[1];
  const { user } = await identify(token);
  req.user = user;
  next();
}

const limit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  skipSuccessfulRequests: true,
  message: { message: "Trop de tentatives. Réessayez plus tard." }
});

auth.post("/register", limit, async (req, res) => {
  const username = text(req.body?.username).toLowerCase();
  const email = text(req.body?.email).toLowerCase();
  const name = text(req.body?.name) || username;
  const password = req.body?.password;
  check(/^[a-z0-9_]{3,30}$/.test(username), 400, "Pseudo invalide.");
  check(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), 400, "Adresse e-mail invalide.");
  check(typeof password === "string" && password.length >= 8 && !bcrypt.truncates(password),
    400, "Mot de passe requis (8 caractères minimum, 72 octets maximum).");
  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({ username, email, name, passwordHash, role: "USER" });
  res.status(201).json(session(user));
});

auth.post("/login", limit, async (req, res) => {
  const username = text(req.body?.username).toLowerCase();
  const password = req.body?.password;
  const user = await User.findOne({ username }).select("+passwordHash");
  check(user && typeof password === "string" && !bcrypt.truncates(password) &&
    await bcrypt.compare(password, user.passwordHash), 401, "Identifiants incorrects.");
  res.json(session(user));
});

auth.get("/me", requireUser, async (req, res) => {
  const connected = await User.exists({ _id: req.user.id, spotify: { $exists: true } });
  res.json({ ...req.user.toObject(), spotifyConnected: Boolean(connected) });
});
