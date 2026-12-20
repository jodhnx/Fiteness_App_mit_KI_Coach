import { auth } from "@/lib/auth";
import { jsonError, jsonOk, handleApiError } from "@/lib/api-response";
import { CONSENT_CATEGORIES, type ConsentCategory } from "@/lib/wearables/consent";
import { grantOwnConsent, revokeOwnConsent } from "@/lib/wearables/consent-store";

function categoriesFrom(body: { categories?: unknown }): ConsentCategory[] | null {
  if (!Array.isArray(body.categories) || body.categories.length === 0) return null;
  const allowed = new Set<string>(CONSENT_CATEGORIES);
  const picked: ConsentCategory[] = [];
  for (const item of body.categories) {
    if (typeof item !== "string" || !allowed.has(item)) return null;
    picked.push(item as ConsentCategory);
  }
  return picked;
}

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) return jsonError("Nicht angemeldet", 401);
    const body = (await req.json().catch(() => ({}))) as {
      connectionId?: unknown;
      categories?: unknown;
      allowCoach?: unknown;
      revoke?: unknown;
    };
    if (typeof body.connectionId !== "string" || !body.connectionId) {
      return jsonError("Verbindung fehlt", 400);
    }
    if (body.revoke === true) {
      await revokeOwnConsent({
        userId: session.user.id,
        connectionId: body.connectionId,
      });
      return jsonOk({ revoked: true });
    }
    const categories = categoriesFrom(body);
    if (!categories) return jsonError("Ungültige Kategorien", 400);
    await grantOwnConsent({
      userId: session.user.id,
      connectionId: body.connectionId,
      categories,
      allowCoach: body.allowCoach === true,
    });
    return jsonOk({ granted: true });
  } catch (error) {
    if (error instanceof Error && error.message === "Verbindung nicht gefunden") {
      return jsonError(error.message, 404);
    }
    return handleApiError(error);
  }
}
