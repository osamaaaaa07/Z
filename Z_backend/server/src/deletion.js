import { User, Tweet, Comment, Follow, Like, Notification } from "./models/index.js";
import { deleteImage } from "./images.js";

export async function deleteTweet(tweet) {
  await Tweet.deleteMany({ $or: [{ _id: tweet.id }, { retweetOf: tweet.id }] });
  await Comment.deleteMany({ tweet: tweet.id });
  await Like.deleteMany({ tweet: tweet.id });
  await Notification.deleteMany({ tweet: tweet.id });
  await User.updateMany({ bookmarks: tweet.id }, { $pull: { bookmarks: tweet.id } });
  await deleteImage(tweet.imageUrl);
}

export async function deleteAccount(user) {
  const id = user.id;
  const originals = await Tweet.find({ author: id, retweetOf: null });
  for (const tweet of originals) await deleteTweet(tweet);
  await Tweet.deleteMany({ author: id });
  await Tweet.updateMany({ mentions: id }, { $pull: { mentions: id } });
  await Comment.deleteMany({ author: id });
  await Like.deleteMany({ user: id });
  await Follow.deleteMany({ $or: [{ follower: id }, { following: id }] });
  await Notification.deleteMany({ $or: [{ actor: id }, { recipient: id }] });
  await user.deleteOne();
  await deleteImage(user.avatarUrl);
}
