import { auth } from "@/lib/auth";
import { jsonError, jsonOk, handleApiError } from "@/lib/api-response";
import { deleteOwnImportedData } from "@/lib/wearables/connection-service";

type Params = { params: Promise<{ id: string }> };

export async function POST(req: Request, { params }: Params) {
  try {
    const session = await auth();
    if (!session?.user?.id) return jsonError("Nicht angemeldet", 401);
    const { id } = await params;
    const body = (await req.json().catch(() => ({}))) as { confirm?: unknown };
    if (body.confirm !== "LÖSCHEN") {
      return jsonError("Bitte mit LÖSCHEN bestätigen", 400);
    }
    const deleted = await deleteOwnImportedData({
      userId: session.user.id,
      connectionId: id,
      confirm: "LÖSCHEN",
    });
    return jsonOk({ deleted });
  } catch (error) {
    if (error instanceof Error && error.message === "Verbindung nicht gefunden") {
      return jsonError(error.message, 404);
    }
    return handleApiError(error);
  }
}
