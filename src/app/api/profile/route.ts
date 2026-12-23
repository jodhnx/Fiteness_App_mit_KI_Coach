import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { dbQuery } from "@/lib/prisma";
import { settingsSchema, validationErrorMessage } from "@/lib/validations";
import { readStoredProfileTargets } from "@/lib/profile-targets-sync";
import { computeProfileTargets } from "@/lib/calorie-target";
import { loadCaloriePlanContext } from "@/lib/calorie-health-context";
import { revalidateTag } from "next/cache";
import { smartGoalCaloriePreview } from "@/lib/smart-goals";
import { buildProfileUpsertData } from "@/lib/profile-patch";
import { startOfDay, isValid } from "date-fns";
import { jsonOk, jsonError, handleApiError } from "@/lib/api-response";
import { formatApiErrorMessage } from "@/lib/format-api-error";
import {
  isProfileSchemaError,
  findProfileByUserId,
  upsertProfileByUserId,
} from "@/lib/profile-db";
import { mergeProfile } from "@/lib/profile-merge";

function logProfile(step: string, detail?: Record<string, unknown>) {
  if (process.env.NODE_ENV === "development" || process.env.DEBUG_PROFILE === "1") {
    console.log("[api/profile]", step, detail ?? "");
  }
}

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) return jsonError("Nicht angemeldet", 401);

    logProfile("GET start", { userId: session.user.id });

    const [profile, user, calorieContext] = await Promise.all([
      dbQuery("profile.get", (db) => findProfileByUserId(session.user.id, db)),
      dbQuery("user.get", (db) =>
        db.user.findUnique({
          where: { id: session.user.id },
          select: {
            id: true,
            name: true,
            username: true,
            email: true,
            image: true,
            role: true,
            onboardingCompletedAt: true,
          },
        })
      ),
      loadCaloriePlanContext(session.user.id),
    ]);

    const computed = profile ? computeProfileTargets(profile, calorieContext) : null;
    const stored = readStoredProfileTargets(profile);
    const calculations = computed
      ? {
          ...computed,
          calorieTarget: stored?.calorieTarget ?? computed.calorieTarget,
          proteinTargetG: stored?.proteinTargetG ?? computed.proteinTargetG,
          carbsTargetG: stored?.carbsTargetG ?? computed.carbsTargetG,
          fatTargetG: stored?.fatTargetG ?? computed.fatTargetG,
          fiberTargetG: stored?.fiberTargetG ?? computed.fiberTargetG,
        }
      : stored;

    logProfile("GET ok");
    return jsonOk({
      user,
      profile,
      onboardingCompleted: Boolean(user?.onboardingCompletedAt),
      calculations,
      smartGoal: profile ? smartGoalCaloriePreview(profile) : null,
    });
  } catch (e) {
    logProfile("GET error", { message: e instanceof Error ? e.message : String(e) });
    return handleApiError(e);
  }
}

export async function PATCH(req: NextRequest) {
  const started = Date.now();
  try {
    const session = await auth();
    if (!session?.user?.id) return jsonError("Nicht angemeldet", 401);

    const userId = session.user.id;
    logProfile("PATCH start", { userId });

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return jsonError("Ungültige Anfrage", 400);
    }

    const parsed = settingsSchema.safeParse(body);
    if (!parsed.success) {
      console.error("[api/profile] validation", parsed.error.flatten());
      return jsonError(validationErrorMessage(parsed), 400);
    }

    const { name, manualCalorieTarget, ...profileFields } = parsed.data;

    if (name) {
      await dbQuery("user.updateName", (db) =>
        db.user.update({ where: { id: userId }, data: { name } })
      );
      logProfile("PATCH user name ok");
    }

    const existing = await dbQuery("profile.findExisting", (db) =>
      findProfileByUserId(userId, db)
    );

    const raw: Record<string, unknown> = {
      ...profileFields,
      ...(typeof manualCalorieTarget === "boolean"
        ? { manualCalorieTarget }
        : {}),
    };

    if (raw.targetWeightDate && typeof raw.targetWeightDate === "string") {
      const d = startOfDay(new Date(raw.targetWeightDate));
      raw.targetWeightDate = isValid(d) ? d : undefined;
    }

    const calorieContext = await loadCaloriePlanContext(userId);
    logProfile("PATCH context loaded");

    const merged = mergeProfile(existing, raw, calorieContext);
    const { create, update } = buildProfileUpsertData(userId, merged);

    const profile = await dbQuery("profile.upsert", (db) =>
      upsertProfileByUserId(userId, create, update, db)
    );

    logProfile("PATCH prisma upsert ok", {
      calorieTarget: profile.calorieTarget,
      ms: Date.now() - started,
    });

    const user = await dbQuery("user.getAfterPatch", (db) =>
      db.user.findUnique({
        where: { id: userId },
        select: { id: true, name: true, username: true, email: true, image: true },
      })
    );

    try {
      revalidateTag(`home-${userId}`);
    } catch (revalidateErr) {
      console.warn("[api/profile] revalidateTag failed", revalidateErr);
    }

    const computedAfterPatch = computeProfileTargets(profile, calorieContext);
    const storedAfterPatch = readStoredProfileTargets(profile);
    const calculations = computedAfterPatch
      ? {
          ...computedAfterPatch,
          calorieTarget: storedAfterPatch?.calorieTarget ?? computedAfterPatch.calorieTarget,
          proteinTargetG: storedAfterPatch?.proteinTargetG ?? computedAfterPatch.proteinTargetG,
          carbsTargetG: storedAfterPatch?.carbsTargetG ?? computedAfterPatch.carbsTargetG,
          fatTargetG: storedAfterPatch?.fatTargetG ?? computedAfterPatch.fatTargetG,
          fiberTargetG: storedAfterPatch?.fiberTargetG ?? computedAfterPatch.fiberTargetG,
        }
      : storedAfterPatch;

    logProfile("PATCH success", { ms: Date.now() - started });

    return jsonOk({
      user,
      profile,
      calculations,
      smartGoal: smartGoalCaloriePreview(profile),
    });
  } catch (e) {
    logProfile("PATCH error", {
      ms: Date.now() - started,
      message: e instanceof Error ? e.message : String(e),
    });
    if (isProfileSchemaError(e)) {
      console.error("[api/profile] schema mismatch", e);
      return jsonError(formatApiErrorMessage(e), 503);
    }
    console.error("[api/profile] PATCH error", e);
    return handleApiError(e);
  }
}
