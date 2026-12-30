import mongoose from "mongoose";

const { Schema, model } = mongoose;
const ObjectId = Schema.Types.ObjectId;

// Small, bounded objects are embedded in their parent documents.
const spotifyAccountSchema = new Schema(
  {
    spotifyUserId: { type: String, required: true },
    accessToken: { type: String, required: true }, // Store encrypted ciphertext, never plaintext.
    refreshToken: { type: String, required: true }, // Store encrypted ciphertext, never plaintext.
    expiresAt: { type: Date, required: true },
  },
  { _id: false }
);

const spotifyTrackSchema = new Schema(
  {
    trackId: { type: String, required: true },
    name: { type: String, required: true },
    artistName: { type: String, required: true },
    albumCoverUrl: { type: String, required: true },
    spotifyUrl: { type: String, required: true },
  },
  { _id: false }
);

// USERS
const userSchema = new Schema(
  {
    username: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      minlength: 3,
      maxlength: 30,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 254,
    },
    passwordHash: { type: String, required: true, select: false },
    name: { type: String, trim: true, maxlength: 80 },
    bookmarks: { type: [{ type: ObjectId, ref: "Tweet" }], select: false },
    role: { type: String, enum: ["USER", "ADMIN"], default: "USER", required: true },
    bio: { type: String, trim: true, maxlength: 160, default: "" },
    avatarUrl: { type: String, trim: true },
    vacationMode: { type: Boolean, default: false, required: true },
    spotify: { type: spotifyAccountSchema, select: false },
    spotifyState: { type: String, select: false },
    stateExpires: { type: Date, select: false },
  },
  { timestamps: true, collection: "users", autoIndex: false }
);
userSchema.index({ username: 1 }, { unique: true, name: "uq_users_username" });
userSchema.index({ email: 1 }, { unique: true, name: "uq_users_email" });

// TWEETS
const tweetSchema = new Schema(
  {
    author: { type: ObjectId, ref: "User", required: true },
    // Original tweets require 1-280 characters. Retweets must not copy content.
    content: {
      type: String,
      trim: true,
      required: function () { return this.retweetOf == null; },
      minlength: 1,
      maxlength: 280,
    },
    imageUrl: { type: String, trim: true },
    // Absent on originals. For a retweet, this points to the original tweet.
    retweetOf: { type: ObjectId, ref: "Tweet" },
    hashtags: {
      type: [{ type: String, trim: true, lowercase: true }],
      default: [],
    },
    mentions: { type: [{ type: ObjectId, ref: "User" }], default: [] },
    spotifyTrack: { type: spotifyTrackSchema },
  },
  { timestamps: true, collection: "tweets", autoIndex: false }
);

tweetSchema.pre("validate", function () {
  if (this.retweetOf != null && this.content != null) {
    this.invalidate("content", "A retweet references the original; it must not copy its content.");
  }
  if (this.retweetOf == null && !this.content?.trim()) {
    this.invalidate("content", "An original tweet requires content.");
  }
});

tweetSchema.index({ author: 1, createdAt: -1 }, { name: "ix_tweets_author_createdAt" });
tweetSchema.index({ hashtags: 1, createdAt: -1 }, { name: "ix_tweets_hashtags_createdAt" });
tweetSchema.index({ createdAt: -1 }, { name: "ix_tweets_createdAt" });
tweetSchema.index({ author: 1, retweetOf: 1 }, {
  unique: true,
  partialFilterExpression: { retweetOf: { $exists: true } },
  name: "uq_tweets_author_retweetOf",
});
tweetSchema.index({ retweetOf: 1 }, { name: "ix_tweets_retweetOf" });

// COMMENTS
const commentSchema = new Schema(
  {
    tweet: { type: ObjectId, ref: "Tweet", required: true },
    author: { type: ObjectId, ref: "User", required: true },
    content: { type: String, required: true, trim: true, minlength: 1, maxlength: 280 },
  },
  { timestamps: true, collection: "comments", autoIndex: false }
);
commentSchema.index({ tweet: 1, createdAt: 1 }, { name: "ix_comments_tweet_createdAt" });

// LIKES
const likeSchema = new Schema(
  {
    user: { type: ObjectId, ref: "User", required: true },
    tweet: { type: ObjectId, ref: "Tweet", required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false }, collection: "likes", autoIndex: false }
);
likeSchema.index({ user: 1, tweet: 1 }, { unique: true, name: "uq_likes_user_tweet" });
likeSchema.index({ tweet: 1 }, { name: "ix_likes_tweet" });

// FOLLOWS
const followSchema = new Schema(
  {
    follower: { type: ObjectId, ref: "User", required: true },
    following: { type: ObjectId, ref: "User", required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false }, collection: "follows", autoIndex: false }
);
followSchema.pre("validate", function () {
  if (this.follower && this.following && this.follower.equals(this.following)) {
    this.invalidate("following", "A user cannot follow themselves.");
  }
});
followSchema.index({ follower: 1, following: 1 }, { unique: true, name: "uq_follows_follower_following" });
followSchema.index({ following: 1 }, { name: "ix_follows_following" });

// NOTIFICATIONS
const notificationSchema = new Schema(
  {
    recipient: { type: ObjectId, ref: "User", required: true },
    actor: { type: ObjectId, ref: "User", required: true },
    type: {
      type: String,
      enum: ["LIKE", "COMMENT", "RETWEET", "MENTION", "FOLLOW"],
      required: true,
    },
    tweet: { type: ObjectId, ref: "Tweet" },
    comment: { type: ObjectId, ref: "Comment" },
    isRead: { type: Boolean, default: false, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false }, collection: "notifications", autoIndex: false }
);
notificationSchema.index({ recipient: 1, createdAt: -1 }, { name: "ix_notifications_recipient_createdAt" });
notificationSchema.index({ recipient: 1, isRead: 1 }, { name: "ix_notifications_recipient_isRead" });

// Explicit collection names keep the database identical to the architecture document.
export const User = model("User", userSchema, "users");
export const Tweet = model("Tweet", tweetSchema, "tweets");
export const Comment = model("Comment", commentSchema, "comments");
export const Like = model("Like", likeSchema, "likes");
export const Follow = model("Follow", followSchema, "follows");
export const Notification = model("Notification", notificationSchema, "notifications");

export const models = [User, Tweet, Comment, Like, Follow, Notification];
