const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp", "image/jpg", ""]);
const MAX_BYTES = 8 * 1024 * 1024;

export function validateImageUpload(file: File): string | null {
  const type = (file.type || "").toLowerCase();
  if (type && !ALLOWED.has(type) && type !== "image/jpg") {
    return "Nur JPEG, PNG oder WebP erlaubt";
  }
  if (file.size > MAX_BYTES) {
    return "Datei zu groß (max. 8 MB)";
  }
  return null;
}

/**
 * Reads the upload into memory for validation and storage.
 * Uploads are never written to the local filesystem — on Vercel that is
 * ephemeral, and `public/` would expose them without authentication.
 */
export async function readUploadBuffer(file: File): Promise<Buffer> {
  return Buffer.from(await file.arrayBuffer());
}

export function sniffImageMime(buffer: Buffer): "image/jpeg" | "image/png" | "image/webp" | "image/heic" | null {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image/jpeg";
  }
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return "image/png";
  }
  if (
    buffer.length >= 12 &&
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP"
  ) {
    return "image/webp";
  }
  if (buffer.length >= 12 && buffer.toString("ascii", 4, 8) === "ftyp") {
    const brand = buffer.toString("ascii", 8, 12).toLowerCase();
    if (brand.includes("hei") || brand.includes("mif") || brand.includes("msf")) {
      return "image/heic";
    }
  }
  return null;
}
