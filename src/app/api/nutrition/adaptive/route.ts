import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { findProfileByUserId, updateProfileByUserId } from "@/lib/profile-db";
import { jsonOk, jsonError, handleApiError } from "@/lib/api-response";
import { suggestAdaptiveCalories } from "@/lib/adaptive-calories";
import { subDays, startOfDay, format } from "date-fns";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) return jsonError("Nicht angemeldet", 401);
    const userId = session.user.id;
    const profile = await findProfileByUserId(userId);
    if (!profile?.calorieTarget) return jsonError("Kein Kalorienziel", 400);
    if (profile.adaptiveCalories === false) {
      return jsonOk({ ready: false, reason: "Automatische Analyse ist deaktiviert." });
    }

    const since = subDays(startOfDay(new Date()), 27);
    const [meals, weights] = await Promise.all([
      prisma.meal.findMany({
        where: { userId, date: { gte: since } },
        select: {
          date: true,
          items: {
            select: {
              quantityG: true,
              foodItem: { select: { calories: true, servingG: true } },
            },
          },
        },
      }),
      prisma.progressEntry.findMany({
        where: { userId, date: { gte: since }, weightKg: { not: null } },
        select: { date: true, weightKg: true },
        orderBy: { date: "asc" },
      }),
    ]);

    const byDay = new Map<string, { calories: number; items: number }>();
    for (const meal of meals) {
      const key = format(meal.date, "yyyy-MM-dd");
      const prev = byDay.get(key) ?? { calories: 0, items: 0 };
      for (const item of meal.items) {
        const serving = item.foodItem.servingG || 100;
        prev.calories += item.foodItem.calories * (item.quantityG / serving);
        prev.items += 1;
      }
      byDay.set(key, prev);
    }

    const days = [...byDay.entries()].map(([date, value]) => ({
      date,
      calories: Math.round(value.calories),
      complete: value.items >= 3 && value.calories >= 800,
    }));

    const suggestion = suggestAdaptiveCalories({
      currentTarget: profile.calorieTarget,
      goalWeeklyKg: profile.weeklyWeightChangeKg ?? 0,
      days,
      weights: weights
        .filter((row) => row.weightKg != null)
        .map((row) => ({
          date: format(row.date, "yyyy-MM-dd"),
          weightKg: row.weightKg!,
        })),
    });
    return jsonOk(suggestion);
  } catch (e) {
    return handleApiError(e);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) return jsonError("Nicht angemeldet", 401);
    const body = (await req.json()) as { accept?: boolean; suggestedTarget?: number };
    if (body.accept !== true) {
      return jsonOk({ kept: true });
    }
    const next = Number(body.suggestedTarget);
    if (!Number.isFinite(next) || next < 1200 || next > 5500) {
      return jsonError("Ungültiges Ziel", 400);
    }
    await updateProfileByUserId(session.user.id, {
      calorieTarget: Math.round(next),
      manualCalorieTarget: true,
    });
    return jsonOk({ accepted: true, calorieTarget: Math.round(next) });
  } catch (e) {
    return handleApiError(e);
  }
}
