import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { jsonError, handleApiError } from "@/lib/api-response";
import {
  contentTypeForKey,
  isLegacyPublicPhoto,
  isOwnedProgressPhotoKey,
} from "@/lib/progress-photo-storage";
import { downloadPrivateObject } from "@/lib/storage/private-storage";

export const runtime = "nodejs";
export const maxDuration = 30;

type Params = { params: Promise<{ id: string }> };

/**
 * Authenticated delivery of a private progress photo.
 * Ownership is resolved from the session, never from the requested path.
 * The bytes are streamed from this origin so the gallery does not depend
 * on a cross-origin signed redirect.
 */
export async function GET(_req: Request, { params }: Params) {
  try {
    const session = await auth();
    if (!session?.user?.id) return jsonError("Nicht angemeldet", 401);
    const { id } = await params;

    const photo = await prisma.progressPhoto.findFirst({
      where: { id, userId: session.user.id },
      select: { imageUrl: true },
    });
    // Same answer for "does not exist" and "belongs to somebody else".
    if (!photo) return jsonError("Foto nicht gefunden", 404);

    if (isLegacyPublicPhoto(photo.imageUrl)) {
      return jsonError("Foto nicht migriert", 404);
    }
    // Defense in depth: the key must live inside this user's prefix.
    if (!isOwnedProgressPhotoKey(photo.imageUrl, session.user.id)) {
      return jsonError("Foto nicht gefunden", 404);
    }

    const file = await downloadPrivateObject(photo.imageUrl);
    if (!file) return jsonError("Foto nicht gefunden", 404);

    return new NextResponse(new Uint8Array(file.body), {
      status: 200,
      headers: {
        "Content-Type": file.contentType || contentTypeForKey(photo.imageUrl),
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (e) {
    return handleApiError(e);
  }
}
