/**
 * Client-side image compression via canvas — no extra dependency.
 * Outputs JPEG for smaller private storage uploads.
 */

export async function compressImageForUpload(
  file: File,
  opts?: { maxEdge?: number; quality?: number }
): Promise<File> {
  const maxEdge = opts?.maxEdge ?? 1600;
  const quality = opts?.quality ?? 0.82;
  const type = (file.type || "").toLowerCase();
  const name = file.name.toLowerCase();
  const looksLikeImage =
    type.startsWith("image/") ||
    /\.(jpe?g|png|webp|heic|heif)$/.test(name);
  if (!looksLikeImage) return file;
  if (file.size < 350_000 && type === "image/jpeg") return file;

  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) {
    const converted = await convertWithImageElement(file, maxEdge, quality).catch(() => null);
    return converted ?? file;
  }

  const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
  const w = Math.max(1, Math.round(bitmap.width * scale));
  const h = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    bitmap.close();
    return file;
  }
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();

  const blob: Blob | null = await new Promise((resolve) =>
    canvas.toBlob((b) => resolve(b), "image/jpeg", quality)
  );
  const mustConvert = type.includes("heic") || type.includes("heif") || /\.(heic|heif)$/.test(name);
  if (!blob) return file;
  if (!mustConvert && blob.size >= file.size) return file;

  const jpegName = file.name.replace(/\.\w+$/, "") + ".jpg";
  return new File([blob], jpegName, { type: "image/jpeg", lastModified: Date.now() });
}

async function convertWithImageElement(
  file: File,
  maxEdge: number,
  quality: number
): Promise<File | null> {
  const url = URL.createObjectURL(file);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("image"));
      img.src = url;
    });
    const scale = Math.min(1, maxEdge / Math.max(image.width, image.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob: Blob | null = await new Promise((resolve) =>
      canvas.toBlob((b) => resolve(b), "image/jpeg", quality)
    );
    if (!blob) return null;
    return new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", {
      type: "image/jpeg",
      lastModified: Date.now(),
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}
