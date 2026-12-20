import { auth } from "@/lib/auth";
import { jsonError, jsonOk, handleApiError } from "@/lib/api-response";
import { disconnectOwnConnection } from "@/lib/wearables/connection-service";

type Params = { params: Promise<{ id: string }> };

export async function POST(_req: Request, { params }: Params) {
  try {
    const session = await auth();
    if (!session?.user?.id) return jsonError("Nicht angemeldet", 401);
    const { id } = await params;
    await disconnectOwnConnection({ userId: session.user.id, connectionId: id });
    return jsonOk({ status: "DISCONNECTED" });
  } catch (error) {
    if (error instanceof Error && error.message === "Verbindung nicht gefunden") {
      return jsonError(error.message, 404);
    }
    return handleApiError(error);
  }
}
