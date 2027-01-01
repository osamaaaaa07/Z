import { Router } from "express";
import { randomBytes, createCipheriv, createDecipheriv } from "node:crypto";
import { User } from "./models/index.js";
import { check, text } from "./http.js";

export const spotify = Router();
const env = process.env;
const key = Buffer.from(env.SPOTIFY_KEY || "", "hex");

function configured() {
  check(key.length === 32 && env.SPOTIFY_CLIENT_ID && env.SPOTIFY_CLIENT_SECRET &&
    env.SPOTIFY_REDIRECT_URI, 503, "SPOTIFY_UNAVAILABLE");
}

// Chaque jeton a son propre vecteur d’initialisation et sa signature GCM.
function encrypt(value) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const data = Buffer.concat([cipher.update(value), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), data]).toString("base64");
}

function decrypt(value) {
  const data = Buffer.from(value, "base64");
  const cipher = createDecipheriv("aes-256-gcm", key, data.subarray(0, 12));
  cipher.setAuthTag(data.subarray(12, 28));
  return Buffer.concat([cipher.update(data.subarray(28)), cipher.final()]).toString();
}

async function request(url, options) {
  const response = await fetch(url, { ...options, signal: AbortSignal.timeout(8000) }).catch(() => null);
  check(response?.ok, 503, "SPOTIFY_UNAVAILABLE");
  return response.json();
}

function tokens(params) {
  const credentials = env.SPOTIFY_CLIENT_ID + ":" + env.SPOTIFY_CLIENT_SECRET;
  return request("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: { Authorization: "Basic " + Buffer.from(credentials).toString("base64") },
    body: new URLSearchParams(params)
  });
}

function read(path, token) {
  return request("https://api.spotify.com/v1/" + path, {
    headers: { Authorization: "Bearer " + token }
  });
}

spotify.get("/auth-url", async (req, res) => {
  configured();
  const state = randomBytes(32).toString("hex");
  await User.updateOne({ _id: req.user.id }, { spotifyState: state, stateExpires: Date.now() + 600000 });
  const query = new URLSearchParams({
    response_type: "code", client_id: env.SPOTIFY_CLIENT_ID, state,
    redirect_uri: env.SPOTIFY_REDIRECT_URI, scope: "user-library-read user-read-private"
  });
  res.json({ url: "https://accounts.spotify.com/authorize?" + query });
});

spotify.post("/callback", async (req, res) => {
  configured();
  const state = text(req.body?.state);
  const code = text(req.body?.code);
  check(state && code, 400, "Autorisation manquante.");
  const user = await User.findOneAndUpdate(
    { _id: req.user.id, spotifyState: state, stateExpires: { $gt: new Date() } },
    { $unset: { spotifyState: 1, stateExpires: 1 } }
  );
  check(user, 400, "Autorisation invalide ou expirée.");
  const result = await tokens({ grant_type: "authorization_code", redirect_uri: env.SPOTIFY_REDIRECT_URI, code });
  const profile = await read("me", result.access_token);
  user.spotify = {
    spotifyUserId: profile.id,
    accessToken: encrypt(result.access_token),
    refreshToken: encrypt(result.refresh_token),
    expiresAt: Date.now() + result.expires_in * 1000
  };
  await user.save();
  res.sendStatus(204);
});

async function accessToken(id) {
  configured();
  const user = await User.findById(id).select("+spotify");
  const account = user.spotify;
  check(account, 503, "SPOTIFY_UNAVAILABLE");
  if (account.expiresAt > Date.now() + 30000) return decrypt(account.accessToken);
  const result = await tokens({ grant_type: "refresh_token", refresh_token: decrypt(account.refreshToken) });
  account.accessToken = encrypt(result.access_token);
  if (result.refresh_token) account.refreshToken = encrypt(result.refresh_token);
  account.expiresAt = Date.now() + result.expires_in * 1000;
  await user.save();
  return result.access_token;
}

function format(track) {
  return {
    trackId: track.id,
    name: track.name,
    artistName: track.artists.map(a => a.name).join(", "),
    albumCoverUrl: track.album.images[0]?.url,
    spotifyUrl: track.external_urls.spotify
  };
}

export async function getTrack(id, trackId) {
  check(typeof trackId === "string" && /^[a-zA-Z0-9]{22}$/.test(trackId), 400, "Titre invalide.");
  return format(await read("tracks/" + trackId, await accessToken(id)));
}

spotify.get("/tracks", async (req, res) => {
  const data = await read("me/tracks?limit=20", await accessToken(req.user.id));
  res.json(data.items.filter(item => item.track?.id && item.track.album.images.length).map(item => format(item.track)));
});

spotify.delete("/connection", async (req, res) => {
  await User.updateOne({ _id: req.user.id }, { $unset: { spotify: 1, spotifyState: 1, stateExpires: 1 } });
  res.sendStatus(204);
});
