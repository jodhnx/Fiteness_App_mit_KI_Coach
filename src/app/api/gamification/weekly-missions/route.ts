import { auth } from "@/lib/auth";
import { jsonError, jsonOk, handleApiError } from "@/lib/api-response";
import { loadWeeklyMissions } from "@/lib/weekly-missions";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) return jsonError("Nicht angemeldet", 401);
    const missions = await loadWeeklyMissions(session.user.id);
    return jsonOk({ missions });
  } catch (error) {
    return handleApiError(error);
  }
}
