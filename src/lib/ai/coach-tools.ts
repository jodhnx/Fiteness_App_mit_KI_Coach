import { z } from "zod";
import type {
  EquipmentType,
  ExerciseDifficulty,
  MuscleGroup,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { searchLocalFoods } from "@/lib/food/food-database-service";
import { normalizeCatalogText } from "@/lib/catalog-search";
import { calendarDayInTimeZone, zonedDayRange } from "@/lib/wearables/time";
import { nutritionDayUtc } from "@/lib/nutrition-day";

export const COACH_DAILY_MESSAGE_LIMIT = 25;

const MUSCLE_GROUPS = [
  "CHEST",
  "BACK",
  "SHOULDERS",
  "BICEPS",
  "TRICEPS",
  "LEGS",
  "ABS",
  "FOREARMS",
  "CALVES",
  "CARDIO",
] as const satisfies readonly MuscleGroup[];

const EQUIPMENT = [
  "BARBELL",
  "DUMBBELL",
  "CABLE",
  "MACHINE",
  "BODYWEIGHT",
  "KETTLEBELL",
  "BAND",
  "SMITH_MACHINE",
  "OTHER",
  "NONE",
] as const satisfies readonly EquipmentType[];

const DIFFICULTIES = [
  "BEGINNER",
  "INTERMEDIATE",
  "ADVANCED",
] as const satisfies readonly ExerciseDifficulty[];

const MUSCLE_ALIASES: Record<string, MuscleGroup> = {
  chest: "CHEST",
  brust: "CHEST",
  back: "BACK",
  ruecken: "BACK",
  rucken: "BACK",
  shoulders: "SHOULDERS",
  schulter: "SHOULDERS",
  schulten: "SHOULDERS",
  biceps: "BICEPS",
  bizeps: "BICEPS",
  triceps: "TRICEPS",
  trizeps: "TRICEPS",
  legs: "LEGS",
  beine: "LEGS",
  abs: "ABS",
  bauch: "ABS",
  forearms: "FOREARMS",
  unterarme: "FOREARMS",
  calves: "CALVES",
  waden: "CALVES",
  cardio: "CARDIO",
};

const EQUIPMENT_ALIASES: Record<string, EquipmentType> = {
  barbell: "BARBELL",
  langhantel: "BARBELL",
  dumbbell: "DUMBBELL",
  kurzhantel: "DUMBBELL",
  kurzhanteln: "DUMBBELL",
  cable: "CABLE",
  kabel: "CABLE",
  kabelzug: "CABLE",
  machine: "MACHINE",
  maschine: "MACHINE",
  bodyweight: "BODYWEIGHT",
  koerpergewicht: "BODYWEIGHT",
  korpergewicht: "BODYWEIGHT",
  kettlebell: "KETTLEBELL",
  band: "BAND",
  smith: "SMITH_MACHINE",
  multipresse: "SMITH_MACHINE",
  other: "OTHER",
  none: "NONE",
};

const DIFFICULTY_ALIASES: Record<string, ExerciseDifficulty> = {
  beginner: "BEGINNER",
  anfaenger: "BEGINNER",
  anfänger: "BEGINNER",
  intermediate: "INTERMEDIATE",
  fortgeschritten: "INTERMEDIATE",
  advanced: "ADVANCED",
};

function asEnum<T extends string>(
  raw: unknown,
  allowed: readonly T[],
  aliases: Record<string, T>
): T | undefined {
  if (typeof raw !== "string" || !raw.trim()) return undefined;
  const direct = raw.trim().toUpperCase();
  if ((allowed as readonly string[]).includes(direct)) return direct as T;
  const key = normalizeCatalogText(raw);
  return aliases[key];
}

const foodQuerySchema = z.object({
  query: z.string().trim().min(2).max(80),
});

const exerciseQuerySchema = z.object({
  query: z.string().trim().min(1).max(80).optional(),
  muscleGroup: z.string().trim().max(40).optional(),
  equipment: z.string().trim().max(40).optional(),
  difficulty: z.string().trim().max(40).optional(),
});

const macroItemSchema = z.object({
  name: z.string().trim().min(1).max(120),
  grams: z.number().positive().max(5000),
  caloriesPer100g: z.number().min(0).max(900),
  proteinPer100g: z.number().min(0).max(100),
  carbsPer100g: z.number().min(0).max(100),
  fatPer100g: z.number().min(0).max(100),
});

const macroListSchema = z.object({
  items: z.array(macroItemSchema).max(12),
});

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

export type MealMacroInput = z.infer<typeof macroItemSchema>;

export type MealMacroResult = {
  items: {
    name: string;
    grams: number;
    calories: number;
    proteinG: number;
    carbsG: number;
    fatG: number;
  }[];
  totals: {
    calories: number;
    proteinG: number;
    carbsG: number;
    fatG: number;
  };
};

/** Deterministic portion math from per-100 g values. Does not look up foods. */
export function calculateMealMacros(items: MealMacroInput[]): MealMacroResult {
  const parsed = macroListSchema.parse({ items });
  const lines = parsed.items.map((item) => {
    const factor = item.grams / 100;
    return {
      name: item.name,
      grams: round1(item.grams),
      calories: Math.round(item.caloriesPer100g * factor),
      proteinG: round1(item.proteinPer100g * factor),
      carbsG: round1(item.carbsPer100g * factor),
      fatG: round1(item.fatPer100g * factor),
    };
  });
  return {
    items: lines,
    totals: {
      calories: lines.reduce((sum, line) => sum + line.calories, 0),
      proteinG: round1(lines.reduce((sum, line) => sum + line.proteinG, 0)),
      carbsG: round1(lines.reduce((sum, line) => sum + line.carbsG, 0)),
      fatG: round1(lines.reduce((sum, line) => sum + line.fatG, 0)),
    },
  };
}

function clip(value: string, max = 500): string {
  if (value.length <= max) return value;
  return `${value.slice(0, max)}…`;
}

/** Compact goal and today's intake for the system prompt. No wearable data. */
export async function loadCoachBaseBrief(userId: string): Promise<string> {
  const context = await getUserContext(userId);
  let calories = 0;
  let protein = 0;
  for (const meal of context.meals) {
    for (const item of meal.items) {
      const factor = item.grams / 100;
      calories += item.caloriesPer100g * factor;
      protein += item.proteinPer100g * factor;
    }
  }
  const profile = context.profile;
  const goal = profile?.nutritionGoal ?? profile?.trainingGoal ?? "kein Ziel gespeichert";
  const calorieTarget =
    profile?.calorieTarget != null ? `${profile.calorieTarget} kcal` : "kein Kalorienziel";
  const proteinTarget =
    profile?.proteinTargetG != null ? `${profile.proteinTargetG} g` : "kein Proteinziel";
  return [
    `Ziel: ${goal}.`,
    `Kalorienziel: ${calorieTarget}.`,
    `Proteinziel: ${proteinTarget}.`,
    `Heute bisher: ${Math.round(calories)} kcal, ${Math.round(protein)} g Protein.`,
  ].join(" ");
}

export async function coachDailyLimitReached(userId: string): Promise<boolean> {
  const ymd = calendarDayInTimeZone(new Date(), "Europe/Vienna");
  const { from } = zonedDayRange(ymd, "Europe/Vienna");
  const count = await prisma.aIChatMessage.count({
    where: {
      role: "user",
      createdAt: { gte: from },
      chat: { userId },
    },
  });
  return count >= COACH_DAILY_MESSAGE_LIMIT;
}

async function getUserContext(userId: string) {
  const ymd = calendarDayInTimeZone(new Date(), "Europe/Vienna");
  const day = nutritionDayUtc(ymd);
  const [profile, meals] = await Promise.all([
    prisma.profile.findUnique({
      where: { userId },
      select: {
        age: true,
        weightKg: true,
        heightCm: true,
        gender: true,
        activityLevel: true,
        trainingGoal: true,
        nutritionGoal: true,
        calorieTarget: true,
        proteinTargetG: true,
        carbsTargetG: true,
        fatTargetG: true,
        waterTargetMl: true,
        experienceLevel: true,
        workoutDaysPerWeek: true,
        trainingLocation: true,
        targetWeightKg: true,
      },
    }),
    prisma.meal.findMany({
      where: { userId, date: day },
      orderBy: { mealType: "asc" },
      select: {
        mealType: true,
        name: true,
        items: {
          select: {
            quantityG: true,
            foodItem: {
              select: {
                name: true,
                brand: true,
                calories: true,
                proteinG: true,
                carbsG: true,
                fatG: true,
              },
            },
          },
        },
      },
    }),
  ]);

  return {
    date: ymd,
    profile,
    meals: meals.map((meal) => ({
      mealType: meal.mealType,
      name: meal.name,
      items: meal.items.slice(0, 12).map((item) => ({
        name: item.foodItem.name,
        brand: item.foodItem.brand,
        grams: item.quantityG,
        caloriesPer100g: item.foodItem.calories,
        proteinPer100g: item.foodItem.proteinG,
        carbsPer100g: item.foodItem.carbsG,
        fatPer100g: item.foodItem.fatG,
      })),
    })),
    note: profile
      ? "Werte stammen aus dem Profil und den heutigen Mahlzeiten. Nährwerte pro 100 g."
      : "Kein Profil gespeichert.",
  };
}

async function searchFoods(userId: string, args: unknown) {
  const parsed = foodQuerySchema.safeParse(args);
  if (!parsed.success) {
    return { foods: [], error: "Suchbegriff fehlt oder ist zu kurz." };
  }
  const found = await searchLocalFoods(userId, parsed.data.query, 8);
  const ids = found
    .map((food) => food.id)
    .filter((id): id is string => typeof id === "string" && id.length > 0);
  if (ids.length === 0) {
    return {
      foods: [],
      note: "Kein Treffer in der NEXFORM-Datenbank. Nichts dazuerfinden.",
    };
  }
  const rows = await prisma.foodItem.findMany({
    where: { id: { in: ids }, OR: [{ userId: null }, { userId }] },
    select: {
      id: true,
      slug: true,
      name: true,
      brand: true,
      category: true,
      calories: true,
      proteinG: true,
      carbsG: true,
      fatG: true,
      fiberG: true,
      servingG: true,
    },
  });
  const order = new Map(ids.map((id, index) => [id, index]));
  rows.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
  return {
    foods: rows.map((row) => ({
      slug: row.slug,
      name: row.name,
      brand: row.brand,
      category: row.category,
      calories: row.calories,
      proteinG: row.proteinG,
      carbsG: row.carbsG,
      fatG: row.fatG,
      fiberG: row.fiberG,
      servingG: row.servingG,
    })),
    note: "Kalorien und Makros sind pro 100 g aus der Datenbank.",
  };
}

async function searchExercises(args: unknown) {
  const parsed = exerciseQuerySchema.safeParse(args ?? {});
  if (!parsed.success) return { exercises: [], error: "Ungültige Übungssuche." };

  const muscleGroup = asEnum(parsed.data.muscleGroup, MUSCLE_GROUPS, MUSCLE_ALIASES);
  const equipment = asEnum(parsed.data.equipment, EQUIPMENT, EQUIPMENT_ALIASES);
  const difficulty = asEnum(parsed.data.difficulty, DIFFICULTIES, DIFFICULTY_ALIASES);
  const query = parsed.data.query?.trim();

  if (
    (parsed.data.muscleGroup && !muscleGroup) ||
    (parsed.data.equipment && !equipment) ||
    (parsed.data.difficulty && !difficulty)
  ) {
    return {
      exercises: [],
      error: "Unbekannter Filter. Nutze die genannten Muskel-, Geräte- oder Schwierigkeitswerte.",
    };
  }

  const filters = [
    muscleGroup ? { muscleGroup } : undefined,
    equipment ? { equipment } : undefined,
    difficulty ? { difficulty } : undefined,
    query
      ? {
          OR: [
            { name: { contains: query, mode: "insensitive" as const } },
            {
              catalogMeta: {
                searchText: { contains: normalizeCatalogText(query) },
              },
            },
          ],
        }
      : undefined,
  ].filter((entry): entry is NonNullable<typeof entry> => entry != null);

  const rows = await prisma.exerciseLibrary.findMany({
    where: { AND: [{ isArchived: false }, ...(filters.length > 0 ? filters : [])] },
    select: {
      slug: true,
      name: true,
      muscleGroup: true,
      difficulty: true,
      equipment: true,
      isCompound: true,
      instructions: true,
      description: true,
    },
    orderBy: [{ usageCount: "desc" }, { name: "asc" }],
    take: 8,
  });

  return {
    exercises: rows.map((row) => ({
      ...row,
      instructions: clip(row.instructions),
      description: clip(row.description, 280),
    })),
    note:
      rows.length === 0
        ? "Keine Übung in der Datenbank. Nichts dazuerfinden."
        : "Nur diese Übungen verwenden.",
  };
}

function calculateFromArgs(args: unknown) {
  const record =
    args && typeof args === "object" ? (args as { items?: unknown }) : {};
  const parsed = macroListSchema.safeParse(record);
  if (!parsed.success) {
    return { error: "Ungültige Zutatenliste für die Makrorechnung." };
  }
  return calculateMealMacros(parsed.data.items);
}

export async function executeCoachTool(
  name: string,
  args: unknown,
  userId: string
): Promise<unknown> {
  try {
    if (name === "get_user_context") return await getUserContext(userId);
    if (name === "search_foods") return await searchFoods(userId, args);
    if (name === "search_exercises") return await searchExercises(args);
    if (name === "calculate_meal_macros") return calculateFromArgs(args);
    return { error: "Unbekanntes Tool" };
  } catch (error) {
    console.error("[coach] tool", name);
    if (error instanceof z.ZodError) {
      return { error: "Ungültige Tool-Eingabe" };
    }
    return { error: "Tool gerade nicht verfügbar" };
  }
}
