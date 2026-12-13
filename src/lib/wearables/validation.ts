import { z } from "zod";
import {
  AGGREGATION_TYPES,
  STANDARD_UNIT,
  WEARABLE_METRICS,
} from "@/lib/wearables/constants";

export const normalizedMeasurementSchema = z
  .object({
    userId: z.string().min(1),
    connectionId: z.string().min(1),
    connectionUserId: z.string().min(1),
    metricType: z.enum(WEARABLE_METRICS),
    value: z.number().finite(),
    unit: z.string().min(1),
    startAt: z.date(),
    endAt: z.date().nullable().optional(),
    source: z.string().max(80).nullable().optional(),
    deviceName: z.string().max(120).nullable().optional(),
    externalSampleId: z.string().max(180).nullable().optional(),
    deduplicationKey: z.string().min(8).max(400),
    sourceTimezone: z.string().max(80).nullable().optional(),
    aggregationType: z.enum(AGGREGATION_TYPES),
  })
  .superRefine((row, ctx) => {
    if (row.userId !== row.connectionUserId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Verbindung gehört einem anderen Benutzer",
        path: ["connectionId"],
      });
    }
    if (row.unit !== STANDARD_UNIT[row.metricType]) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Einheit entspricht nicht der Standard-Einheit",
        path: ["unit"],
      });
    }
    if (row.value < 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Negativer Messwert",
        path: ["value"],
      });
    }
    if (row.endAt && row.endAt < row.startAt) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Ende liegt vor dem Beginn",
        path: ["endAt"],
      });
    }
  });

export type NormalizedMeasurement = z.infer<typeof normalizedMeasurementSchema>;
