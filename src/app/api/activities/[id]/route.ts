import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { jsonOk, jsonError, handleApiError } from "@/lib/api-response";
import { z } from "zod";
import { computeAvgSpeedKmh } from "@/lib/activity-service";

type Params = { params: Promise<{ id: string }> };

const patchSchema = z.object({
  durationSec: z.coerce.number().int().positive().max(86400).optional(),
  distanceM: z.coerce.number().positive().max(500_000).nullable().optional(),
  caloriesBurned: z.coerce.number().int().positive().max(10000).nullable().optional(),
  notes: z.string().max(500).nullable().optional(),
});

export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    const session = await auth();
    if (!session?.user?.id) return jsonError("Nicht angemeldet", 401);
    const { id } = await params;
    const parsed = patchSchema.safeParse(await req.json());
    if (!parsed.success) return jsonError("Ungültige Eingabe");

    const existing = await prisma.enduranceActivity.findFirst({
      where: { id, userId: session.user.id },
    });
    if (!existing) return jsonError("Aktivität nicht gefunden", 404);

    const durationSec = parsed.data.durationSec ?? existing.durationSec;
    const distanceM =
      parsed.data.distanceM === undefined ? existing.distanceM : parsed.data.distanceM;
    const activity = await prisma.enduranceActivity.update({
      where: { id: existing.id },
      data: {
        durationSec,
        distanceM,
        caloriesBurned:
          parsed.data.caloriesBurned === undefined
            ? existing.caloriesBurned
            : parsed.data.caloriesBurned,
        notes: parsed.data.notes === undefined ? existing.notes : parsed.data.notes,
        avgSpeedKmh: computeAvgSpeedKmh(distanceM ?? undefined, durationSec) ?? existing.avgSpeedKmh,
      },
    });
    return jsonOk({ activity });
  } catch (e) {
    return handleApiError(e);
  }
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  try {
    const session = await auth();
    if (!session?.user?.id) return jsonError("Nicht angemeldet", 401);
    const { id } = await params;
    const result = await prisma.enduranceActivity.deleteMany({
      where: { id, userId: session.user.id },
    });
    if (result.count === 0) return jsonError("Aktivität nicht gefunden", 404);
    return jsonOk({ success: true });
  } catch (e) {
    return handleApiError(e);
  }
}
