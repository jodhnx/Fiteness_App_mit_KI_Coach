import { auth } from "@/lib/auth";
import { jsonError, jsonOk, handleApiError } from "@/lib/api-response";
import { listMeasurementsForUser } from "@/lib/wearables/repository";
import {
  parseMetricLimit,
  parseMetricName,
  parseMetricRange,
} from "@/lib/wearables/metrics-query";

export async function GET(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) return jsonError("Nicht angemeldet", 401);
    const url = new URL(req.url);
    const range = parseMetricRange(url.searchParams.get("from"), url.searchParams.get("to"));
    if (!range) return jsonError("Zeitraum fehlt oder ist ungültig", 400);
    const metric = parseMetricName(url.searchParams.get("metric"));
    if (metric === "invalid") return jsonError("Unbekannter Messwert", 400);
    const limit = parseMetricLimit(url.searchParams.get("limit"));
    if (limit == null) return jsonError("Limit ist keine positive ganze Zahl bis 500", 400);
    const { from, to } = range;
    const rows = await listMeasurementsForUser({
      userId: session.user.id,
      metricType: metric ?? undefined,
      from,
      to,
      limit,
    });
    return jsonOk({
      rows: rows.map((row) => ({
        metricType: row.metricType,
        value: row.value,
        unit: row.unit,
        startAt: row.startAt,
        aggregationType: row.aggregationType,
        source: row.source,
        externalSampleId: row.externalSampleId,
      })),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
