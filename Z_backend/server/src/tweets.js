import { Router } from "express";
import { User, Tweet, Like, Comment, Follow, Notification } from "./models/index.js";
import { check, paginate, text } from "./http.js";
import { image, saveWithImage } from "./images.js";
import { notify } from "./notifications.js";
import { findUser } from "./users.js";
import { deleteTweet } from "./deletion.js";
import { getTrack } from "./spotify.js";

export const tweets = Router();

// Les interactions visent toujours le message original.
async function original(id) {
  let tweet = await Tweet.findById(id);
  if (tweet?.retweetOf) tweet = await Tweet.findById(tweet.retweetOf);
  check(tweet, 404, "Publication introuvable.");
  return tweet;
}

async function details(posts) {
  const ids = posts.map(post => post.id);
  const likes = await Like.find({ tweet: { $in: ids } });
  const reposts = await Tweet.find({ retweetOf: { $in: ids } });
  const comments = await Comment.find({ tweet: { $in: ids } }).select("tweet");
  return posts.map(post => {
    const likedBy = likes.filter(l => l.tweet.equals(post._id)).map(l => l.user);
    const repostedBy = reposts.filter(r => r.retweetOf.equals(post._id)).map(r => r.author);
    return {
      ...post.toObject(), likedBy, repostedBy,
      likeCount: likedBy.length,
      retweetCount: repostedBy.length,
      commentCount: comments.filter(c => c.tweet.equals(post._id)).length
    };
  });
}

async function list(req, res, authors) {
  const filter = { retweetOf: null };
  const tag = text(req.query.hashtag).replace(/^#/, "").toLowerCase();
  if (tag) filter.hashtags = tag;
  if (authors) {
    const shared = await Tweet.find({ author: { $in: authors }, retweetOf: { $ne: null } }).distinct("retweetOf");
    filter.$or = [{ author: { $in: authors } }, { _id: { $in: shared } }];
  }
  const posts = await paginate(Tweet.find(filter).sort({ _id: -1 }), req.query);
  res.json(await details(posts));
}

tweets.get("/tweets", (req, res) => list(req, res));
tweets.get("/tweets/feed", async (req, res) => {
  const following = await Follow.find({ follower: req.user.id }).distinct("following");
  await list(req, res, [req.user._id, ...following]);
});
tweets.get("/users/:username/tweets", async (req, res) => {
  const user = await findUser(req.params.username);
  await list(req, res, [user._id]);
});
tweets.get("/tweets/:id", async (req, res) => {
  const post = await original(req.params.id);
  res.json((await details([post]))[0]);
});

async function savePost(req, post) {
  const content = text(req.body?.content);
  check(content && content.length <= 280, 400, "Publication de 1 à 280 caractères requise.");
  const previous = post.mentions.map(String);
  const tags = content.toLowerCase().match(/#[\p{L}\d_]+/gu) || [];
  const mentions = content.toLowerCase().match(/@\w+/g) || [];
  const usernames = mentions.map(m => m.slice(1));
  post.content = content;
  post.hashtags = [...new Set(tags.map(t => t.slice(1)))];
  post.mentions = await User.find({ username: { $in: usernames } }).distinct("_id");

  const trackId = req.body.spotifyTrackId;
  if (trackId !== undefined && trackId !== post.spotifyTrack?.trackId) {
    post.spotifyTrack = trackId ? await getTrack(req.user.id, trackId) : undefined;
  }
  await saveWithImage(post, "imageUrl", req);
  await Notification.deleteMany({ type: "MENTION", tweet: post.id, recipient: { $nin: post.mentions } });
  for (const id of post.mentions) {
    if (!previous.includes(String(id))) await notify(req, id, "MENTION", post.id);
  }
}

tweets.post("/tweets", image, async (req, res) => {
  const post = new Tweet({ author: req.user.id });
  await savePost(req, post);
  res.status(201).json(post);
});

tweets.put("/tweets/:id", image, async (req, res) => {
  const post = await original(req.params.id);
  check(post.author.equals(req.user._id), 403, "Seul l’auteur peut modifier ce post.");
  await savePost(req, post);
  res.json(post);
});

function canDelete(user, item) {
  check(item.author.equals(user._id) || user.role === "ADMIN", 403, "Suppression interdite.");
}

tweets.delete("/tweets/:id", async (req, res) => {
  const post = await Tweet.findById(req.params.id);
  check(post && !post.retweetOf, 404, "Publication originale introuvable.");
  canDelete(req.user, post);
  await deleteTweet(post);
  res.sendStatus(204);
});

tweets.post("/tweets/:id/likes", async (req, res) => {
  const post = await original(req.params.id);
  const like = await Like.create({ user: req.user.id, tweet: post.id });
  await notify(req, post.author, "LIKE", post.id);
  res.status(201).json(like);
});

tweets.delete("/tweets/:id/likes", async (req, res) => {
  const post = await original(req.params.id);
  await Like.deleteOne({ user: req.user.id, tweet: post.id });
  await Notification.deleteMany({ actor: req.user.id, tweet: post.id, type: "LIKE" });
  res.sendStatus(204);
});

tweets.post("/tweets/:id/retweets", async (req, res) => {
  const post = await original(req.params.id);
  const repost = await Tweet.create({ author: req.user.id, retweetOf: post.id });
  await notify(req, post.author, "RETWEET", post.id);
  res.status(201).json(repost);
});

tweets.delete("/tweets/:id/retweets", async (req, res) => {
  const post = await original(req.params.id);
  await Tweet.deleteOne({ author: req.user.id, retweetOf: post.id });
  await Notification.deleteMany({ actor: req.user.id, tweet: post.id, type: "RETWEET" });
  res.sendStatus(204);
});

tweets.post("/tweets/:id/bookmarks", async (req, res) => {
  const post = await original(req.params.id);
  await User.updateOne({ _id: req.user.id }, { $addToSet: { bookmarks: post.id } });
  res.sendStatus(204);
});

tweets.delete("/tweets/:id/bookmarks", async (req, res) => {
  await User.updateOne({ _id: req.user.id }, { $pull: { bookmarks: req.params.id } });
  res.sendStatus(204);
});

tweets.get("/comments", async (req, res) => {
  res.json(await paginate(Comment.find().sort({ _id: 1 }), req.query));
});

tweets.get("/tweets/:id/comments", async (req, res) => {
  const post = await original(req.params.id);
  res.json(await paginate(Comment.find({ tweet: post.id }).sort({ _id: 1 }), req.query));
});

tweets.post("/tweets/:id/comments", async (req, res) => {
  const post = await original(req.params.id);
  const comment = await Comment.create({
    tweet: post.id, author: req.user.id, content: text(req.body?.content)
  });
  await notify(req, post.author, "COMMENT", post.id, comment.id);
  res.status(201).json(comment);
});

tweets.put("/comments/:id", async (req, res) => {
  const comment = await Comment.findById(req.params.id);
  check(comment, 404, "Commentaire introuvable.");
  check(comment.author.equals(req.user._id), 403, "Seul l’auteur peut modifier ce commentaire.");
  comment.content = text(req.body?.content);
  await comment.save();
  res.json(comment);
});

tweets.delete("/comments/:id", async (req, res) => {
  const comment = await Comment.findById(req.params.id);
  check(comment, 404, "Commentaire introuvable.");
  canDelete(req.user, comment);
  await comment.deleteOne();
  await Notification.deleteMany({ comment: comment.id });
  res.sendStatus(204);
});
