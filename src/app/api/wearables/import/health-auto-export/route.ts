import { jsonError, jsonOk } from "@/lib/api-response";
import { importHealthAutoExport } from "@/lib/wearables/sync";

function bearer(req: Request): string | null {
  const header = req.headers.get("authorization");
  if (!header) return null;
  const [scheme, token] = header.split(" ");
  if (scheme?.toLowerCase() !== "bearer" || !token) return null;
  return token;
}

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
  if (result.errorCode === "UNAUTHORIZED") return jsonError("Nicht autorisiert", 401);
  if (result.errorCode === "PAYLOAD_TOO_LARGE") return jsonError("Anfrage zu groß", 413);
  if (result.errorCode === "RATE_LIMIT") return jsonError("Zu viele Importe", 429);
  return jsonOk(result);
}
