import multer from "multer";
import sharp from "sharp";
import { randomUUID } from "node:crypto";
import { unlink } from "node:fs/promises";
import mongoose from "mongoose";
import { resolve } from "node:path";
import { check } from "./http.js";

export const directory = resolve("uploads");
const upload = multer({ limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 8, fieldSize: 4096 } });
export const image = upload.single("image");
const validUrl = /^\/uploads\/[a-f0-9-]{36}\.webp$/;
// Le disque de Render est temporaire. Chaque image est réencodée avant stockage.
const Photo = mongoose.model("Photo", new mongoose.Schema({
  _id: String,
  data: { type: Buffer, required: true }
}), "photos");

export async function serveImage(req, res, next) {
  const url = "/uploads/" + req.params.name;
  if (!validUrl.test(url)) return next();
  const photo = await Photo.findById(url);
  if (!photo) return next();
  res.type("image/webp").send(Buffer.from(photo.data));
}

// Toujours décoder et réencoder le fichier, sans se fier au type envoyé.
export async function saveWithImage(document, field, req) {
  const previous = document[field];
  let url;
  if (req.file) {
    const input = sharp(req.file.buffer, { limitInputPixels: 25000000 });
    const info = await input.metadata().catch(() => null);
    check(["jpeg", "png", "webp"].includes(info?.format), 400, "Image JPEG, PNG ou WebP requise.");
    const buffer = await input.rotate().resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
      .webp().toBuffer().catch(() => null);
    check(buffer, 400, "Image illisible.");
    url = "/uploads/" + randomUUID() + ".webp";
    await Photo.create({ _id: url, data: buffer });
    document[field] = url;
  } else if (req.body?.removeImage === "true") {
    document[field] = undefined;
  }
  try {
    await document.save();
  } catch (error) {
    await deleteImage(url);
    throw error;
  }
  if (previous !== document[field]) await deleteImage(previous);
}

export async function deleteImage(url) {
  if (!validUrl.test(url)) return;
  const result = await Photo.deleteOne({ _id: url });
  if (result.deletedCount) return;
  // Compatibilité avec les anciennes images locales.
  await unlink(resolve("." + url)).catch(error => {
    if (error.code !== "ENOENT") console.warn("Image non supprimée", error.code);
  });
}
