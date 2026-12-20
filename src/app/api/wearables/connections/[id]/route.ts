import { auth } from "@/lib/auth";
import { jsonError, jsonOk, handleApiError } from "@/lib/api-response";
import { updateOwnConnection } from "@/lib/wearables/connection-service";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Params) {
  try {
    const session = await auth();
    if (!session?.user?.id) return jsonError("Nicht angemeldet", 401);
    const { id } = await params;
    const body = (await req.json().catch(() => ({}))) as { displayName?: unknown };
    if (typeof body.displayName !== "string" || body.displayName.trim().length < 1) {
      return jsonError("Name fehlt", 400);
    }
    await updateOwnConnection({
      userId: session.user.id,
      connectionId: id,
      displayName: body.displayName.trim(),
    });
    return jsonOk({ ok: true });
  } catch (error) {
    if (error instanceof Error && error.message === "Verbindung nicht gefunden") {
      return jsonError(error.message, 404);
    }
    return handleApiError(error);
  }
}
