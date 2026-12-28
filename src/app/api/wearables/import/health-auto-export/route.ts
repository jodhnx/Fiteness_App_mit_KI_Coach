import { jsonError, jsonOk } from "@/lib/api-response";
import { importHealthAutoExport } from "@/lib/wearables/sync";

function bearer(req: Request): string | null {
  const header = req.headers.get("authorization");
  if (!header) return null;
  const [scheme, token] = header.split(" ");
  if (scheme?.toLowerCase() !== "bearer" || !token) return null;
  return token;
}

export const maxDuration = 60;

/** The iPhone app logs every 2xx as success, so a rejected import must not answer 200. */
const FAILURES: Record<string, { status: number; message: string }> = {
  UNAUTHORIZED: { status: 401, message: "Nicht autorisiert" },
  CONSENT: { status: 403, message: "Diese Datenkategorien sind in NEXFORM nicht freigegeben" },
  PAYLOAD_TOO_LARGE: { status: 413, message: "Export zu groß. Batch Requests einschalten" },
  TIME: { status: 422, message: "Zeitgruppierung fehlt. Time Grouping auf Day oder Hour stellen" },
  PAYLOAD: { status: 422, message: "Export Format JSON und Export Version 2 wählen" },
  EMPTY: { status: 422, message: "Der Export enthielt keine unterstützten Messwerte" },
  RATE_LIMIT: { status: 429, message: "Zu viele Importe" },
  IMPORT: { status: 500, message: "Import abgebrochen" },
};

export async function POST(req: Request) {
  const url = new URL(req.url);
  if (url.searchParams.has("token") || url.searchParams.has("access_token")) {
    return jsonError("Token gehört nicht in die URL", 400);
  }
  const rawToken = bearer(req);
  if (!rawToken) return jsonError("Nicht autorisiert", 401);

  const text = await req.text();
  let body: unknown = null;
  if (text.length > 0) {
    try {
      body = JSON.parse(text);
    } catch {
      return jsonError("Ungültiges JSON", 400);
    }
  }
  const result = await importHealthAutoExport({
    rawToken,
    body,
    aggregationHeader: req.headers.get("automation-aggregation"),
    byteLength: text.length,
  });
  if (result.status === "FAILED") {
    const failure = FAILURES[result.errorCode ?? "IMPORT"] ?? FAILURES.IMPORT!;
    return jsonError(failure.message, failure.status, result.errorCode);
  }
  return jsonOk(result);
}
