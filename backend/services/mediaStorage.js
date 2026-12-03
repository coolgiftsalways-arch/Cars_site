// Where uploaded photos and videos live.
//   • Cloudinary keys set  → files go to Cloudinary; the database stores their https URLs.
//   • No keys (local dev)  → files stay in backend/uploads; the database stores "/uploads/<file>".
// Use Cloudinary for any host whose disk is wiped on restart (Render, Railway, …).
import fs from "node:fs/promises";
import { v2 as cloudinary } from "cloudinary";
import { env, isCloudinaryConfigured } from "../config/env.js";

export { isCloudinaryConfigured };

if (isCloudinaryConfigured()) {
  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret,
    secure: true,
  });
}

// Images get automatic format + quality (WebP/AVIF, smaller files) from Cloudinary's CDN.
const optimisedImageUrl = (url) => url.replace("/image/upload/", "/image/upload/f_auto,q_auto/");

// Uploads one local file to Cloudinary and returns its public URL.
export async function uploadToCloudinary(filePath, { video = false } = {}) {
  const options = {
    folder: `${env.cloudinary.folder}/${video ? "videos" : "images"}`,
    resource_type: video ? "video" : "image",
  };
  const result = video
    ? // Videos go up in 20 MB chunks so big files don't time out.
      await new Promise((resolve, reject) =>
        cloudinary.uploader.upload_large(filePath, { ...options, chunk_size: 20 * 1024 * 1024 }, (error, res) =>
          error ? reject(error) : resolve(res),
        ),
      )
    : await cloudinary.uploader.upload(filePath, options);
  if (!result?.secure_url) throw new Error("Cloudinary did not return a URL.");
  return video ? result.secure_url : optimisedImageUrl(result.secure_url);
}

// Sends every multer file to Cloudinary (in parallel) and sets file.url.
// The temporary copy on disk is always removed afterwards.
export async function storeFiles(files, isVideo) {
  if (!isCloudinaryConfigured()) {
    for (const file of files) file.url = `/uploads/${file.filename}`;
    return;
  }
  try {
    await Promise.all(
      files.map(async (file) => {
        file.url = await uploadToCloudinary(file.path, { video: isVideo(file) });
      }),
    );
  } finally {
    await Promise.all(files.map((file) => fs.rm(file.path, { force: true })));
  }
}
