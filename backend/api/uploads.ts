import multer from "multer";
import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { del, put } from "@vercel/blob";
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

/**
 * Saves a receipt photo and returns the path to store on the expense. On Vercel (where
 * BLOB_READ_WRITE_TOKEN is set) it goes to Vercel Blob and a full URL comes back; locally, with no
 * token, it's written to data/uploads and served from /uploads, so local dev needs no extra key.
 */
export async function saveReceiptImage(buffer: Buffer, ext: string, contentType: string): Promise<string> {
  const filename = `${randomUUID()}${ext}`;
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const blob = await put(`receipts/${filename}`, buffer, { access: "public", contentType });
    return blob.url;
  }
  await mkdir(UPLOADS_DIR, { recursive: true });
  await writeFile(resolveUploadPath(filename), buffer);
  return `/uploads/${filename}`;
}

/** Best-effort removal of a stored receipt photo, wherever it was saved. */
export async function deleteReceiptImage(storedPath: string): Promise<void> {
  if (storedPath.startsWith("http")) {
    await del(storedPath).catch(() => {});
    return;
  }
  await unlink(resolveUploadPath(storedPath.split("/").pop()!)).catch(() => {});
}
