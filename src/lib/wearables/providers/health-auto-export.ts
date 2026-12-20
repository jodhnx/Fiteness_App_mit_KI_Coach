/**
 * Runtime check for documented Health Auto Export JSON (version 2 metrics).
 * Does not convert units or invent missing fields.
 * Workout objects are accepted only as objects; their inner contract is not fully published here.
 */

import { z } from "zod";

const HAE_DATE =
  /^\d{4}-\d{2}-\d{2}(?: \d{2}:\d{2}:\d{2} [+-]\d{4})?$/;

const haeDate = z.string().regex(HAE_DATE, "Ungültiges Health-Auto-Export-Datum");

const qtyPoint = z.object({
  qty: z.number().finite(),
  date: haeDate,
  source: z.string().optional(),
});

const heartPoint = z.object({
  date: haeDate,
  Min: z.number().finite(),
  Avg: z.number().finite(),
  Max: z.number().finite(),
  source: z.string().optional(),
});

const pressurePoint = z.object({
  date: haeDate,
  systolic: z.number().finite(),
  diastolic: z.number().finite(),
  source: z.string().optional(),
});

const sleepSummary = z.object({
  date: haeDate,
  totalSleep: z.number().finite(),
  asleep: z.number().finite().optional(),
  core: z.number().finite().optional(),
  deep: z.number().finite().optional(),
  rem: z.number().finite().optional(),
  awake: z.number().finite().optional(),
  sleepStart: haeDate.optional(),
  sleepEnd: haeDate.optional(),
  source: z.string().optional(),
});

const sleepSegment = z.object({
  date: haeDate,
  start: haeDate.optional(),
  end: haeDate.optional(),
  qty: z.number().finite(),
  value: z.enum([
    "Awake",
    "Asleep",
    "In Bed",
    "Core",
    "REM",
    "Deep",
    "Unspecified",
  ]),
  source: z.string().optional(),
});

const metric = z
  .object({
    name: z.string().min(1),
    units: z.string().min(1),
    data: z.array(z.unknown()),
  })
  .superRefine((row, ctx) => {
    const check = (schema: z.ZodType, index: number, value: unknown) => {
      const parsed = schema.safeParse(value);
      if (!parsed.success) {
        ctx.addIssue({
          code: "custom",
          message: parsed.error.issues[0]?.message ?? "Ungültiger Datenpunkt",
          path: ["data", index],
        });
      }
    };
    row.data.forEach((point, index) => {
      if (row.name === "heart_rate") check(heartPoint, index, point);
      else if (row.name === "blood_pressure") check(pressurePoint, index, point);
      else if (row.name === "sleep_analysis") {
        const summary = sleepSummary.safeParse(point);
        const segment = sleepSegment.safeParse(point);
        if (!summary.success && !segment.success) {
          ctx.addIssue({
            code: "custom",
            message: "Schlafpunkt entspricht keiner dokumentierten Form",
            path: ["data", index],
          });
        }
      } else check(qtyPoint, index, point);
    });
  });

export const healthAutoExportSchema = z.object({
  data: z
    .object({
      metrics: z.array(metric).optional(),
      workouts: z.array(z.record(z.string(), z.unknown())).optional(),
    })
    .passthrough(),
});

export type HealthAutoExportPayload = z.infer<typeof healthAutoExportSchema>;

export function parseHealthAutoExport(payload: unknown):
  | { ok: true; value: HealthAutoExportPayload }
  | { ok: false; message: string } {
  const parsed = healthAutoExportSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Ungültige Health-Auto-Export-Datei",
    };
  }
  return { ok: true, value: parsed.data };
}
