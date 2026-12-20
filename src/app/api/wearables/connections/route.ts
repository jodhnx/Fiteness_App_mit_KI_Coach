import { auth } from "@/lib/auth";
import { jsonError, jsonOk, handleApiError } from "@/lib/api-response";
import {
  createHealthAutoExportConnection,
  listOwnConnections,
} from "@/lib/wearables/connection-service";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) return jsonError("Nicht angemeldet", 401);
    const connections = await listOwnConnections(session.user.id);
    return jsonOk({ connections });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) return jsonError("Nicht angemeldet", 401);
    const body = (await req.json().catch(() => ({}))) as { displayName?: unknown };
    const displayName = typeof body.displayName === "string" ? body.displayName : null;
    const connection = await createHealthAutoExportConnection({
      userId: session.user.id,
      displayName,
    });
    return jsonOk({ connection }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
