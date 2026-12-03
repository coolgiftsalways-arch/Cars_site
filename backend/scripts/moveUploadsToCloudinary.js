// One-time move: uploads every file in backend/uploads that products, categories
// or past orders point to, then rewrites those "/uploads/..." paths to Cloudinary URLs.
//   npm run uploads:cloudinary
// Safe to run again: anything already on Cloudinary is skipped. Local files are not deleted.
import fs from "node:fs";
import path from "node:path";
import mongoose from "mongoose";
import { env, isCloudinaryConfigured } from "../config/env.js";
import { connectDB } from "../config/db.js";
import { UPLOAD_DIR } from "../middleware/uploadMiddleware.js";
import { uploadToCloudinary } from "../services/mediaStorage.js";
import Category from "../models/Category.js";
import Order from "../models/Order.js";
import Product from "../models/Product.js";

const VIDEO_EXT = /\.(mp4|webm|mov)$/i;
const moved = new Map(); // "/uploads/x.jpg" → Cloudinary URL
const missing = new Set();
let uploads = 0;

async function cloudUrl(value) {
  if (typeof value !== "string" || !value.startsWith("/uploads/")) return value;
  if (moved.has(value)) return moved.get(value);
  const file = path.join(UPLOAD_DIR, path.basename(value));
  if (!fs.existsSync(file)) {
    missing.add(value);
    return value;
  }
  const url = await uploadToCloudinary(file, { video: VIDEO_EXT.test(file) });
  moved.set(value, url);
  uploads += 1;
  console.log(`  ✓ ${value} → ${url}`);
  return url;
}

const mapAll = async (list = []) => {
  const out = [];
  for (const item of list) out.push(await cloudUrl(item));
  return out;
};
const changed = (a, b) => JSON.stringify(a) !== JSON.stringify(b);

async function main() {
  if (!isCloudinaryConfigured()) {
    console.error("Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET in backend/.env first.");
    process.exit(1);
  }
  await connectDB(env.mongoUri);
  let docs = 0;

  console.log("Products…");
  for (const product of await Product.find({ $or: [{ images: /^\/uploads\// }, { videos: /^\/uploads\// }] })) {
    const images = await mapAll(product.images);
    const videos = await mapAll(product.videos);
    if (changed(images, product.images) || changed(videos, product.videos)) {
      await Product.updateOne({ _id: product._id }, { $set: { images, videos } });
      docs += 1;
    }
  }

  console.log("Categories…");
  for (const category of await Category.find({ image: /^\/uploads\// })) {
    const image = await cloudUrl(category.image);
    if (image !== category.image) {
      await Category.updateOne({ _id: category._id }, { $set: { image } });
      docs += 1;
    }
  }

  console.log("Orders…");
  for (const order of await Order.find({ "items.image": /^\/uploads\// }, { items: 1 }).lean()) {
    const set = {};
    for (const [index, item] of order.items.entries()) {
      const image = await cloudUrl(item.image);
      if (image !== item.image) set[`items.${index}.image`] = image;
    }
    if (Object.keys(set).length) {
      await Order.updateOne({ _id: order._id }, { $set: set });
      docs += 1;
    }
  }

  console.log(`\nDone: ${uploads} file(s) uploaded, ${docs} record(s) updated.`);
  if (missing.size) console.warn(`⚠ ${missing.size} file(s) were not found in backend/uploads and were left as is:\n  ${[...missing].join("\n  ")}`);
}

main()
  .catch((error) => {
    console.error("Move failed:", error?.message || error);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
