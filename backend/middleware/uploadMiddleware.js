// Admin uploads: product photos + videos, category images.
// multer first saves each file to backend/uploads; finishUploads then either
// moves it to Cloudinary (when configured) or keeps it there, served from
// /uploads/<file> (videos stream with Range requests). See services/mediaStorage.js.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import multer from "multer";
import { storeFiles } from "../services/mediaStorage.js";
import { badRequest } from "../utils/apiResponse.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const UPLOAD_DIR = path.resolve(__dirname, "..", "uploads");
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const IMAGE_TYPES = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp", "image/avif": ".avif" };
const VIDEO_TYPES = { "video/mp4": ".mp4", "video/webm": ".webm", "video/quicktime": ".mov" };

export const MAX_IMAGE_MB = 5;
export const MAX_VIDEO_MB = 100;

const isVideoField = (file) => file.fieldname === "videos";
const extensionFor = (file) => (isVideoField(file) ? VIDEO_TYPES : IMAGE_TYPES)[file.mimetype];

const storage = multer.diskStorage({
  destination: UPLOAD_DIR,
  filename: (req, file, cb) => cb(null, `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${extensionFor(file)}`),
});

const upload = multer({
  storage,
  // The biggest allowed file; images are held to MAX_IMAGE_MB by finishUploads.
  limits: { fileSize: MAX_VIDEO_MB * 1024 * 1024, files: 11 },
  fileFilter: (req, file, cb) => {
    if (extensionFor(file)) return cb(null, true);
    cb(
      badRequest(
        isVideoField(file)
          ? "Videos must be MP4, WebM or MOV files."
          : "Only JPG, PNG, WebP or AVIF images can be uploaded.",
      ),
    );
  },
});

export default upload;

// Product form: up to 8 photos and 3 videos per save.
export const productMedia = upload.fields([
  { name: "images", maxCount: 8 },
  { name: "videos", maxCount: 3 },
]);

const allFiles = (req) => (req.file ? [req.file] : Array.isArray(req.files) ? req.files : Object.values(req.files || {}).flat());

// Use after productMedia / upload.single: rejects (and deletes) any image over
// MAX_IMAGE_MB, then stores the files (Cloudinary or local disk).
export async function finishUploads(req, res, next) {
  const files = allFiles(req);
  const tooBig = files.find((file) => !isVideoField(file) && file.size > MAX_IMAGE_MB * 1024 * 1024);
  if (tooBig) {
    for (const file of files) fs.rm(file.path, { force: true }, () => {});
    throw badRequest(`Each image must be ${MAX_IMAGE_MB} MB or smaller ("${tooBig.originalname}" is too big).`);
  }
  try {
    await storeFiles(files, isVideoField);
  } catch (error) {
    console.error("Upload to Cloudinary failed:", error?.message || error);
    throw badRequest(`Upload failed: ${error?.message || "Cloudinary did not accept the file"}. Please try again.`);
  }
  next();
}

// Stored URL for every uploaded file of one field ("images", "videos", "image").
export const uploadedPaths = (req, field = "images") =>
  allFiles(req)
    .filter((file) => (field === "images" ? !isVideoField(file) : file.fieldname === field))
    .map((file) => file.url || `/uploads/${file.filename}`);

// Review form: up to 4 photos.
export const reviewMedia = upload.fields([{ name: "images", maxCount: 4 }]);
