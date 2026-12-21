import { NextRequest } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { jsonOk, jsonError, handleApiError } from "@/lib/api-response";
import { getOrCreateMeal, loadNutritionDashboard } from "@/lib/nutrition-service";
import { nutritionDayUtc, parseNutritionDayYmd } from "@/lib/nutrition-day";
import { recomputeNutritionStreak, updateNutritionStreak } from "@/lib/nutrition-streak";

const schema = z.object({
  mode: z.enum(["copy", "move"]),
  date: z.string(),
  mealType: z.enum(["BREAKFAST", "LUNCH", "DINNER", "SNACK"]),
});

type Params = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, { params }: Params) {
  try {
    const session = await auth();
    if (!session?.user?.id) return jsonError("Nicht angemeldet", 401);
    const { id } = await params;
    const parsed = schema.safeParse(await req.json());
    if (!parsed.success) return jsonError("Ungültige Eingabe");
    const ymd = parseNutritionDayYmd(parsed.data.date);
    if (!ymd) return jsonError("Ungültiges Datum");

    const item = await prisma.mealItem.findFirst({
      where: { id, meal: { userId: session.user.id } },
      include: { meal: true },
    });
    if (!item) return jsonError("Eintrag nicht gefunden", 404);

    const targetDate = nutritionDayUtc(ymd);
    const targetMeal = await getOrCreateMeal(session.user.id, targetDate, parsed.data.mealType);

    if (parsed.data.mode === "copy") {
      await prisma.mealItem.create({
        data: {
          mealId: targetMeal.id,
          foodItemId: item.foodItemId,
          quantityG: item.quantityG,
        },
      });
    } else {
      await prisma.mealItem.update({
        where: { id: item.id },
        data: { mealId: targetMeal.id },
      });
    }

    await updateNutritionStreak(session.user.id, targetDate);
    const sourceLeft = await prisma.mealItem.count({
      where: { meal: { userId: session.user.id, date: item.meal.date } },
    });
    if (sourceLeft === 0) await recomputeNutritionStreak(session.user.id);

    const dashboard = await loadNutritionDashboard(session.user.id, item.meal.date);
    return jsonOk({ ok: true, dashboard });
  } catch (error) {
    return handleApiError(error);
  }
}
