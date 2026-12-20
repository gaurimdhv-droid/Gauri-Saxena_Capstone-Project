import multer from "multer";
import { resolve } from "node:path";
import { UPLOADS_DIR } from "../paths.js";

const ALLOWED_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/heic"]);

// Images are held in memory only (never written to the function's disk, which doesn't persist on
// Vercel). The expense route uploads the buffer to Vercel Blob and stores the returned URL.
export const uploadImage = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      cb(new Error("Unsupported image type. Upload a JPEG, PNG, WEBP or HEIC photo."));
      return;
    }
    cb(null, true);
  },
});

/** Stored image paths are either full Blob URLs (new uploads) or legacy local "/uploads/..." paths. */
export function uploadPathToUrl(storedPath: string): string {
  if (storedPath.startsWith("http")) return storedPath;
  const filename = storedPath.split("/").pop()!;
  return `/uploads/${filename}`;
}

export function resolveUploadPath(filename: string): string {
  return resolve(UPLOADS_DIR, filename);
}
