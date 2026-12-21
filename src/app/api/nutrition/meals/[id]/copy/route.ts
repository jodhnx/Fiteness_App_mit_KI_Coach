import { NextRequest } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { jsonOk, jsonError, handleApiError } from "@/lib/api-response";
import { getOrCreateMeal, loadNutritionDashboard } from "@/lib/nutrition-service";
import { nutritionDayUtc, parseNutritionDayYmd } from "@/lib/nutrition-day";
import { updateNutritionStreak } from "@/lib/nutrition-streak";

const schema = z.object({
  date: z.string(),
  mealType: z.enum(["BREAKFAST", "LUNCH", "DINNER", "SNACK"]).optional(),
  mode: z.enum(["copy", "move"]).default("copy"),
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

    const meal = await prisma.meal.findFirst({
      where: { id, userId: session.user.id },
      include: { items: true },
    });
    if (!meal) return jsonError("Mahlzeit nicht gefunden", 404);

    const targetDate = nutritionDayUtc(ymd);
    const targetMeal = await getOrCreateMeal(
      session.user.id,
      targetDate,
      parsed.data.mealType ?? meal.mealType
    );

    if (parsed.data.mode === "move") {
      await prisma.mealItem.updateMany({
        where: { mealId: meal.id },
        data: { mealId: targetMeal.id },
      });
    } else {
      if (meal.items.length > 0) {
        await prisma.mealItem.createMany({
          data: meal.items.map((item) => ({
            mealId: targetMeal.id,
            foodItemId: item.foodItemId,
            quantityG: item.quantityG,
          })),
        });
      }
    }

    await updateNutritionStreak(session.user.id, targetDate);
    const dashboard = await loadNutritionDashboard(session.user.id, meal.date);
    return jsonOk({ ok: true, dashboard });
  } catch (error) {
    return handleApiError(error);
  }
}
