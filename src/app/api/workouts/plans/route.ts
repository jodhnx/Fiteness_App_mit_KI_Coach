import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import { jsonOk, jsonError, handleApiError } from "@/lib/api-response";
import { createPlanFromTemplate, createPlanFromCatalog } from "@/lib/workout-plans";
import { PLAN_CATALOG } from "@/lib/plan-catalog";
import type { PlanTemplateType, Prisma } from "@prisma/client";
import { subDays } from "date-fns";
import { resolveDayStatus, type DayStatus } from "@/lib/plan-day-status";
import {
  defaultPlanSets,
  repsSummaryFromSets,
  serializePlanSetTargets,
  type PlanSetTarget,
} from "@/lib/plan-exercise-sets";
import { MAX_CUSTOM_PLAN_DAYS } from "@/lib/custom-plan-draft";

const setTargetSchema = z.object({
  weightKg: z.number().nullable().optional(),
  reps: z.number().int().positive().nullable().optional(),
});

const createExerciseSchema = z.object({
  exerciseLibraryId: z.string().min(1),
  targetSets: z.number().int().positive().max(20).optional(),
  targetReps: z.string().max(20).optional(),
  restSeconds: z.number().int().positive().max(600).optional(),
  notes: z.string().max(500).optional(),
  setTargets: z.array(setTargetSchema).max(20).optional(),
});

const createSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  template: z
    .enum([
      "PUSH_PULL_LEGS",
      "UPPER_LOWER",
      "FULL_BODY",
      "BRO_SPLIT",
      "BEGINNER",
      "HYPERTROPHY",
      "FAT_LOSS",
      "STRENGTH",
      "SCIENCE_PPL",
      "SCIENCE_UPPER_LOWER",
      "SCIENCE_FULL_BODY",
      "HYPERTROPHY_FOCUS",
      "STRENGTH_FOCUS",
      "CUTTING_FOCUS",
      "CUSTOM",
    ])
    .optional()
    .default("CUSTOM"),
  catalogKey: z.string().optional(),
  description: z.string().max(1000).optional(),
  days: z
    .array(
      z.object({
        name: z.string().min(1).max(100),
        description: z.string().max(500).optional(),
        exercises: z.array(createExerciseSchema).max(40).optional(),
      })
    )
    .min(1)
    .max(MAX_CUSTOM_PLAN_DAYS)
    .optional(),
});

const planListSelect = {
  id: true,
  name: true,
  description: true,
  template: true,
  isActive: true,
  archivedAt: true,
  updatedAt: true,
  days: {
    orderBy: { dayOrder: "asc" as const },
    select: {
      id: true,
      name: true,
      dayOrder: true,
      exercises: {
        select: {
          id: true,
          exercise: { select: { equipment: true, difficulty: true, muscleGroup: true } },
        },
      },
    },
  },
};

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) return jsonError("Nicht angemeldet", 401);

    const archived = req.nextUrl.searchParams.get("archived") === "1";
    const plans = await prisma.workoutPlan.findMany({
      where: {
        userId: session.user.id,
        archivedAt: archived ? { not: null } : null,
      },
      select: planListSelect,
      orderBy: { updatedAt: "desc" },
    });

    const planIds = plans.map((p) => p.id);
    const lastSessions =
      planIds.length > 0
        ? await prisma.workoutSession.findMany({
            where: {
              userId: session.user.id,
              workoutPlanId: { in: planIds },
              status: "COMPLETED",
            },
            orderBy: { completedAt: "desc" },
            select: { workoutPlanId: true, completedAt: true },
          })
        : [];

    const since = subDays(new Date(), 14);
    const cycleSessions =
      planIds.length > 0
        ? await prisma.workoutSession.findMany({
            where: {
              userId: session.user.id,
              workoutPlanId: { in: planIds },
              status: "COMPLETED",
              completedAt: { gte: since },
            },
            select: { workoutPlanId: true, workoutDayId: true, completedAt: true },
          })
        : [];

    const completedByPlan = new Map<string, Set<string>>();
    for (const s of cycleSessions) {
      if (!s.workoutPlanId || !s.workoutDayId) continue;
      if (!completedByPlan.has(s.workoutPlanId)) {
        completedByPlan.set(s.workoutPlanId, new Set());
      }
      completedByPlan.get(s.workoutPlanId)!.add(s.workoutDayId);
    }

    const lastByPlan = new Map<string, string>();
    for (const s of lastSessions) {
      if (s.workoutPlanId && !lastByPlan.has(s.workoutPlanId) && s.completedAt) {
        lastByPlan.set(s.workoutPlanId, s.completedAt.toISOString());
      }
    }

    const enriched = plans.map((p) => {
      const completedIds = completedByPlan.get(p.id) ?? new Set<string>();
      const dayStatuses = p.days
        .filter((d) => d.exercises.length > 0)
        .map((d) => ({
          id: d.id,
          name: d.name,
          status: resolveDayStatus(d.exercises.length, completedIds, d.id) as DayStatus,
        }));
      const equipment = [
        ...new Set(
          p.days.flatMap((d) => d.exercises.map((ex) => ex.exercise.equipment).filter(Boolean))
        ),
      ];
      const difficulties = p.days.flatMap((d) =>
        d.exercises.map((ex) => ex.exercise.difficulty).filter(Boolean)
      );
      const level =
        difficulties.length === 0
          ? null
          : difficulties.sort(
              (a, b) =>
                difficulties.filter((item) => item === b).length -
                difficulties.filter((item) => item === a).length
            )[0] ?? null;
      return {
        ...p,
        days: p.days.map((d) => ({
          id: d.id,
          name: d.name,
          dayOrder: d.dayOrder,
          exercises: d.exercises.map((ex) => ({ id: ex.id })),
        })),
        equipment,
        level,
        lastSessionAt: lastByPlan.get(p.id) ?? null,
        dayStatuses,
      };
    });

    return jsonOk({ plans: enriched, catalogCount: PLAN_CATALOG.length });
  } catch (e) {
    return handleApiError(e);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) return jsonError("Nicht angemeldet", 401);
    const body = await req.json();
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) return jsonError("Ungültige Eingabe");

    const template = parsed.data.template as PlanTemplateType;

    if (parsed.data.catalogKey) {
      const plan = await createPlanFromCatalog(
        session.user.id,
        parsed.data.catalogKey,
        parsed.data.name
      );
      return jsonOk({ plan }, 201);
    }

    if (template !== "CUSTOM") {
      const plan = await createPlanFromTemplate(
        session.user.id,
        template,
        parsed.data.name
      );
      return jsonOk({ plan }, 201);
    }

    const dayTemplates =
      parsed.data.days ??
      [{ name: "Tag 1", description: "Erster Trainingstag – Übungen hinzufügen." }];

    const exerciseIds = [
      ...new Set(
        dayTemplates.flatMap((day) =>
          (day.exercises ?? []).map((exercise) => exercise.exerciseLibraryId)
        )
      ),
    ];
    if (exerciseIds.length > 0) {
      const known = await prisma.exerciseLibrary.findMany({
        where: { id: { in: exerciseIds } },
        select: { id: true },
      });
      if (known.length !== exerciseIds.length) {
        return jsonError("Unbekannte Übung", 400);
      }
    }

    for (const day of dayTemplates) {
      const ids = (day.exercises ?? []).map((exercise) => exercise.exerciseLibraryId);
      if (new Set(ids).size !== ids.length) {
        return jsonError("Doppelte Übung in einem Trainingstag", 400);
      }
    }

    const plan = await prisma.$transaction(async (tx) =>
      tx.workoutPlan.create({
        data: {
          userId: session.user.id,
          name: parsed.data.name ?? "Mein Plan",
          template: "CUSTOM",
          description: parsed.data.description,
          days: {
            create: dayTemplates.map((day, index) => ({
              name: day.name,
              description: day.description ?? null,
              dayOrder: index,
              exercises: day.exercises?.length
                ? {
                    create: day.exercises.map((exercise, exerciseIndex) => {
                      const setTargets = serializePlanSetTargets(
                        (exercise.setTargets?.length
                          ? exercise.setTargets
                          : defaultPlanSets(exercise.targetSets ?? 3)) as PlanSetTarget[]
                      );
                      return {
                        exerciseLibraryId: exercise.exerciseLibraryId,
                        orderIndex: exerciseIndex,
                        targetSets: exercise.targetSets ?? setTargets.length,
                        targetReps:
                          exercise.targetReps ?? repsSummaryFromSets(setTargets),
                        restSeconds: exercise.restSeconds ?? 90,
                        notes: exercise.notes ?? null,
                        setTargets: setTargets as Prisma.InputJsonValue,
                      };
                    }),
                  }
                : undefined,
            })),
          },
        },
        select: {
          id: true,
          name: true,
          days: {
            orderBy: { dayOrder: "asc" },
            select: { id: true, name: true, dayOrder: true },
          },
        },
      })
    );

    return jsonOk({ plan }, 201);
  } catch (e) {
    console.error("PLAN CREATE ERROR:", e);
    return handleApiError(e);
  }
}
