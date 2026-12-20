import { auth } from "@/lib/auth";
import { jsonError, jsonOk, handleApiError } from "@/lib/api-response";
import { parseNutritionDayYmd } from "@/lib/nutrition-day";
import { summarizeSummableDay } from "@/lib/wearables/aggregation";
import { listDayReadingsForUser, listSleepSessionsForUser } from "@/lib/wearables/repository";
import { inferSleepKind, summarizeSleepNights } from "@/lib/wearables/sleep-summary";
import { shiftCalendarDay, zonedDayRange } from "@/lib/wearables/time";

const LOOKBACK_DAYS = 14;
const READ_LIMIT = 500;

export async function GET(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) return jsonError("Nicht angemeldet", 401);
    const url = new URL(req.url);
    const day = parseNutritionDayYmd(url.searchParams.get("day"));
    const timeZone = url.searchParams.get("timeZone")?.trim() ?? "";
    if (!day || !timeZone) return jsonError("Tag und Zeitzone fehlen", 400);
    let range: { from: Date; to: Date };
    let lookback: { from: Date };
    try {
      range = zonedDayRange(day, timeZone);
      lookback = zonedDayRange(shiftCalendarDay(day, -LOOKBACK_DAYS), timeZone);
    } catch {
      return jsonError("Zeitzone oder Tag ist ungültig", 400);
    }

    const [steps, energy, sleepRows] = await Promise.all([
      listDayReadingsForUser({
        userId: session.user.id,
        metricType: "STEPS",
        from: range.from,
        to: range.to,
        limit: READ_LIMIT,
      }),
      listDayReadingsForUser({
        userId: session.user.id,
        metricType: "ACTIVE_ENERGY",
        from: range.from,
        to: range.to,
        limit: READ_LIMIT,
      }),
      listSleepSessionsForUser({
        userId: session.user.id,
        from: lookback.from,
        to: range.to,
        limit: 100,
      }),
    ]);

    const stepSummary = summarizeSummableDay(steps.rows, { truncated: steps.truncated });
    const energySummary = summarizeSummableDay(energy.rows, { truncated: energy.truncated });
    const nights = summarizeSleepNights(
      sleepRows.map((row) => ({
        ...row,
        kind: inferSleepKind(row),
        timeZone: row.sourceTimezone || timeZone,
      }))
    );
    const latest = nights.filter((night) => night.durationSec != null).at(-1) ?? null;
    const yesterday = shiftCalendarDay(day, -1);

    return jsonOk({
      day,
      timeZone,
      from: range.from.toISOString(),
      to: range.to.toISOString(),
      steps: {
        value: stepSummary.value,
        unit: "count",
        limitation: stepSummary.limitation,
        hidden: steps.hidden,
        source: steps.rows.length === 1 ? steps.rows[0]?.source ?? null : null,
      },
      activeEnergy: {
        value: energySummary.value,
        unit: "kcal",
        limitation: energySummary.limitation,
        hidden: energy.hidden,
        source: energy.rows.length === 1 ? energy.rows[0]?.source ?? null : null,
        countsTowardCalorieGoal: false,
      },
      sleep: latest
        ? {
            durationSec: latest.durationSec,
            wakeDay: latest.wakeDay,
            limitation: latest.limitation,
            stale: latest.wakeDay < yesterday,
            source: null,
          }
        : {
            durationSec: null,
            wakeDay: null,
            limitation: sleepRows.length === 100 ? "Zu viele Schlafintervalle." : null,
            stale: false,
            source: null,
          },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
