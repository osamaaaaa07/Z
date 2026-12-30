import { test, after } from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { cleanup, url } from "./local.js";
import { User, Comment, Notification, Like, Follow, Tweet } from "../src/models/index.js";

after(cleanup);

async function api(token, method, path, status, body) {
  const headers = {};
  if (token) headers.Authorization = "Bearer " + token;
  if (body && !(body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(body);
  }
  const response = await fetch(url + "/api" + path, { method, headers, body });
  const result = response.status === 204 ? null : await response.json();
  assert.equal(response.status, status, method + " " + path + " " + (result?.message || ""));
  return result;
}

test("Comptes, permissions, publications et suppression en cascade", async () => {
  const alice = { username: "alice", email: "a@example.com", password: "test-password", role: "ADMIN" };
  const bob = { username: "bob", email: "b@example.com", password: "test-password" };
  await api(null, "GET", "/tweets", 401);
  await api(null, "POST", "/auth/register", 201, alice);
  await api(null, "POST", "/auth/register", 409, alice);
  await api(null, "POST", "/auth/login", 401, { ...alice, password: "incorrect" });
  const a = (await api(null, "POST", "/auth/login", 200, alice)).token;
  const b = (await api(null, "POST", "/auth/register", 201, bob)).token;
  const me = await api(a, "GET", "/auth/me", 200);
  assert.equal(me.role, "USER");
  assert.equal(me.passwordHash, undefined);
  await api(a, "GET", "/admin/users", 403);
  await api(b, "GET", "/spotify/auth-url", 503);
  await api(b, "POST", "/users/bob/follow", 400);
  await api(b, "POST", "/users/alice/follow", 201);
  await api(b, "POST", "/users/alice/follow", 409);
  const publicUser = (await api(a, "GET", "/users/alice/followers", 200))[0];
  assert.equal(publicUser.username, "bob");
  assert.equal(publicUser.email, undefined);

  await api(a, "POST", "/tweets", 400, { content: "x".repeat(281) });
  const form = new FormData();
  form.set("content", "Salut @bob @bob #Campus");
  form.set("image", new Blob(["fake"]), "photo.png");
  await api(a, "POST", "/tweets", 400, form);
  const png = await sharp({ create: { width: 8, height: 8, channels: 3, background: "red" } }).png().toBuffer();
  form.set("image", new Blob([png]), "photo.png");
  const post = await api(a, "POST", "/tweets", 201, form);
  const photo = await fetch(url + post.imageUrl);
  assert.equal(photo.status, 200);
  assert.equal(photo.headers.get("content-type"), "image/webp");
  const stored = await Tweet.db.collection("photos").findOne({ _id: post.imageUrl });
  assert.deepEqual(Buffer.from(await photo.arrayBuffer()), Buffer.from(stored.data.buffer));
  const path = "/tweets/" + post._id;
  await api(b, "PUT", path, 403, { content: "interdit" });
  await api(b, "DELETE", path, 403);
  assert.equal((await api(b, "GET", "/tweets/feed?hashtag=campus", 200)).length, 1);
  assert.equal((await api(a, "GET", "/tweets?page=2&limit=1", 200)).length, 0);
  const notes = await api(b, "GET", "/notifications", 200);
  assert.equal(notes.length, 1);
  const read = "/notifications/" + notes[0]._id + "/read";
  await api(a, "PUT", read, 404);
  await api(b, "PUT", read, 200);
  const share = await api(b, "POST", path + "/retweets", 201);
  const like = await api(b, "POST", "/tweets/" + share._id + "/likes", 201);
  assert.equal(like.tweet, post._id);
  await api(b, "POST", path + "/likes", 409);
  await api(b, "POST", path + "/bookmarks", 204);
  const comment = await api(b, "POST", path + "/comments", 201, { content: "OK" });
  await api(b, "PUT", "/comments/" + comment._id, 200, { content: "merci" });
  await api(a, "DELETE", "/comments/" + comment._id, 403);
  const details = await api(a, "GET", path, 200);
  assert.deepEqual([details.likeCount, details.commentCount, details.retweetCount], [1, 1, 1]);
  await User.updateOne({ username: "bob" }, { role: "ADMIN" });
  await api(b, "PUT", path, 403, { content: "interdit" });
  await api(b, "DELETE", "/admin/users/" + me._id, 204);
  await api(a, "GET", "/auth/me", 401);
  assert.deepEqual((await api(b, "GET", "/auth/me", 200)).bookmarks, []);
  assert.equal((await fetch(url + post.imageUrl)).status, 404);
  assert.equal(await Tweet.db.collection("photos").countDocuments(), 0);
  for (const model of [Comment, Notification, Like, Follow, Tweet]) {
    assert.equal(await model.countDocuments(), 0);
  }
});

test("Spotify simulé : état à usage unique, jetons privés et titre joint", async t => {
  process.env.SPOTIFY_CLIENT_ID = "test";
  const realFetch = globalThis.fetch;
  const track = {
    id: "a".repeat(22), name: "Titre de test", artists: [{ name: "Artiste" }],
    album: { images: [{ url: "https://example.com/test.png" }] },
    external_urls: { spotify: "https://example.com/test" }
  };
  t.mock.method(globalThis, "fetch", async (address, options) => {
    if (address.startsWith(url + "/")) return realFetch(address, options);
    if (address === "https://accounts.spotify.com/api/token") {
      return Response.json({ access_token: "access-test", refresh_token: "refresh-test", expires_in: 3600 });
    }
    assert.equal(options.headers.Authorization, "Bearer access-test");
    if (address.endsWith("/me")) return Response.json({ id: "spotify-test" });
    if (address.includes("/me/tracks")) return Response.json({ items: [{ track }] });
    assert.ok(address.endsWith("/tracks/" + track.id));
    return Response.json(track);
  });
  const user = { username: "zoe", email: "zoe@example.com", password: "test-password" };
  const { token } = await api(null, "POST", "/auth/register", 201, user);
  const auth = await api(token, "GET", "/spotify/auth-url", 200);
  const state = new URL(auth.url).searchParams.get("state");
  await api(token, "POST", "/spotify/callback", 400, { state: "incorrect", code: "test" });
  await api(token, "POST", "/spotify/callback", 204, { state, code: "test" });
  await api(token, "POST", "/spotify/callback", 400, { state, code: "test" });
  const me = await api(token, "GET", "/auth/me", 200);
  assert.equal(me.spotifyConnected, true);
  assert.equal(me.spotify, undefined);
  const saved = await User.findById(me._id).select("+spotify");
  assert.notEqual(saved.spotify.accessToken, "access-test");
  assert.notEqual(saved.spotify.refreshToken, "refresh-test");
  const [first] = await api(token, "GET", "/spotify/tracks", 200);
  const post = await api(token, "POST", "/tweets", 201, { content: "Test", spotifyTrackId: first.trackId });
  assert.equal(post.spotifyTrack.trackId, track.id);
  await api(token, "DELETE", "/spotify/connection", 204);
  assert.equal((await api(token, "GET", "/auth/me", 200)).spotifyConnected, false);
});
