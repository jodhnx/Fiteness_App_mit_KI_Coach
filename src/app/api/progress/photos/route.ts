import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { analyzeProgressPhoto } from "@/lib/openai";
import { rateLimit } from "@/lib/security/rate-limit";
import { jsonOk, jsonError, handleApiError } from "@/lib/api-response";
import { awardXP } from "@/lib/gamification";
import { readUploadBuffer, sniffImageMime, validateImageUpload } from "@/lib/secure-upload";

export const runtime = "nodejs";
export const maxDuration = 30;
import {
  buildProgressPhotoKey,
  extensionForMime,
  progressPhotoImageUrl,
} from "@/lib/progress-photo-storage";
import {
  deletePrivateObject,
  downloadPrivateObject,
  isPrivateStorageConfigured,
  uploadPrivateObject,
} from "@/lib/storage/private-storage";
import { encodePhotoCaption } from "@/lib/progress-photo-meta";
import { isValid } from "date-fns";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) return jsonError("Nicht angemeldet", 401);

    const photos = await prisma.progressPhoto.findMany({
      where: { userId: session.user.id },
      orderBy: { takenAt: "desc" },
      take: 120,
      select: {
        id: true,
        caption: true,
        takenAt: true,
        aiProgress: true,
      },
    });

    const res = jsonOk({
      photos: photos.map((photo) => ({
        ...photo,
        takenAt: photo.takenAt.toISOString(),
        imageUrl: progressPhotoImageUrl(photo.id),
      })),
    });
    res.headers.set("Cache-Control", "private, no-store");
    return res;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) return jsonError("Nicht angemeldet", 401);
    const userId = session.user.id;

    const limit = rateLimit(`photo:${userId}`, 20, 3600_000);
    if (!limit.success) return jsonError("Zu viele Uploads", 429);

    if (!isPrivateStorageConfigured()) {
      return jsonError(
        "Foto-Speicher nicht konfiguriert — SUPABASE_SERVICE_ROLE_KEY fehlt",
        503
      );
    }

    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const captionRaw = (formData.get("caption") as string) || undefined;
    const weightRaw = formData.get("weightKg");
    const takenAtRaw = formData.get("takenAt");
    const analyzeFlag = String(formData.get("analyze") ?? "0") === "1";
    const clientUploadIdRaw = formData.get("clientUploadId");
    const clientUploadId =
      typeof clientUploadIdRaw === "string" && clientUploadIdRaw.trim()
        ? clientUploadIdRaw.trim().slice(0, 80)
        : null;

    if (!file) return jsonError("Keine Datei");

    if (clientUploadId) {
      try {
        const existing = await prisma.progressPhoto.findFirst({
          where: { userId, clientUploadId },
        });
        if (existing) {
          return jsonOk(
            { photo: { ...existing, imageUrl: progressPhotoImageUrl(existing.id) } },
            200
          );
        }
      } catch {
        /* column may be absent until the additive migration is applied */
      }
    }

    const invalid = validateImageUpload(file);
    if (invalid) return jsonError(invalid);

    const weightKg =
      weightRaw != null && String(weightRaw).trim()
        ? Number(String(weightRaw).replace(",", "."))
        : null;
    const caption = encodePhotoCaption(
      captionRaw,
      weightKg != null && Number.isFinite(weightKg) ? weightKg : null
    );

    let takenAt = new Date();
    if (typeof takenAtRaw === "string" && /^\d{4}-\d{2}-\d{2}$/.test(takenAtRaw.trim())) {
      const [year, month, day] = takenAtRaw.trim().split("-").map(Number);
      const d = new Date(year!, month! - 1, day!, 12, 0, 0, 0);
      if (isValid(d)) takenAt = d;
    }

    const buffer = await readUploadBuffer(file);
    const sniffed = sniffImageMime(buffer);
    const rawType = (file.type || "").toLowerCase();
    const name = (file.name || "").toLowerCase();
    const contentType =
      sniffed ||
      rawType ||
      (name.endsWith(".png")
        ? "image/png"
        : name.endsWith(".webp")
          ? "image/webp"
          : name.endsWith(".heic") || name.endsWith(".heif")
            ? "image/heic"
            : "image/jpeg");
    if (contentType.includes("heic") || contentType.includes("heif")) {
      return jsonError("Dieses iPhone-Foto konnte nicht umgewandelt werden. Bitte erneut als JPEG wählen.");
    }
    if (!["image/jpeg", "image/png", "image/webp", "image/jpg"].includes(contentType)) {
      return jsonError("Nur JPEG, PNG oder WebP erlaubt");
    }
    const storageKey = buildProgressPhotoKey(
      userId,
      extensionForMime(contentType)
    );

    await uploadPrivateObject(storageKey, buffer, contentType);

    // Privacy: never send progress photos to AI unless the client opts in.
    let analysis = {
      analysis: null as string | null,
      bodyFat: null as string | null,
      muscle: null as string | null,
      progress: null as string | null,
    };
    if (analyzeFlag) {
      const base64 = buffer.toString("base64");
      const ai = await analyzeProgressPhoto(base64, userId);
      analysis = {
        analysis: ai.analysis ?? null,
        bodyFat: ai.bodyFat ?? null,
        muscle: ai.muscle ?? null,
        progress: ai.progress ?? null,
      };
    }

    let photo;
    try {
      photo = await prisma.progressPhoto.create({
        data: {
          userId,
          imageUrl: storageKey,
          caption,
          takenAt,
          aiAnalysis: analysis.analysis,
          aiBodyFat: analysis.bodyFat,
          aiMuscle: analysis.muscle,
          aiProgress: analysis.progress,
          ...(clientUploadId ? { clientUploadId } : {}),
        },
      });
    } catch (e) {
      if (clientUploadId) {
        const existing = await prisma.progressPhoto.findFirst({
          where: { userId, clientUploadId },
        }).catch(() => null);
        if (existing) {
          await deletePrivateObject(storageKey).catch(() => {});
          return jsonOk(
            { photo: { ...existing, imageUrl: progressPhotoImageUrl(existing.id) } },
            200
          );
        }
        try {
          photo = await prisma.progressPhoto.create({
            data: {
              userId,
              imageUrl: storageKey,
              caption,
              takenAt,
              aiAnalysis: analysis.analysis,
              aiBodyFat: analysis.bodyFat,
              aiMuscle: analysis.muscle,
              aiProgress: analysis.progress,
            },
          });
        } catch (retryError) {
          await deletePrivateObject(storageKey).catch(() => {});
          throw retryError;
        }
      } else {
        await deletePrivateObject(storageKey).catch(() => {});
        throw e;
      }
    }

    const stored = await prisma.progressPhoto.findFirst({
      where: { id: photo.id, userId },
      select: { id: true, caption: true, takenAt: true, aiProgress: true },
    });
    if (!stored) {
      return jsonError("Foto wurde nicht in der Datenbank gespeichert", 500);
    }

    const readable = await downloadPrivateObject(storageKey);
    if (!readable) {
      await prisma.progressPhoto.deleteMany({ where: { id: stored.id, userId } }).catch(() => {});
      await deletePrivateObject(storageKey).catch(() => {});
      return jsonError("Foto wurde gespeichert, konnte aber nicht wieder gelesen werden", 500);
    }

    await awardXP(userId, 25, "Fortschrittsfoto hochgeladen").catch(() => {});

    return jsonOk(
      {
        photo: {
          ...stored,
          takenAt: stored.takenAt.toISOString(),
          imageUrl: progressPhotoImageUrl(stored.id),
        },
      },
      201
    );
  } catch (e) {
    return handleApiError(e);
  }
}
