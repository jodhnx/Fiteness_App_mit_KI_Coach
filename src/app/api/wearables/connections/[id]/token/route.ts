import { auth } from "@/lib/auth";
import { jsonError, jsonOk, handleApiError } from "@/lib/api-response";
import {
  issueWearableCredential,
  rotateWearableCredential,
} from "@/lib/wearables/credential-store";
import { CredentialDeniedError } from "@/lib/wearables/credential-store";

type Params = { params: Promise<{ id: string }> };

export async function POST(req: Request, { params }: Params) {
  try {
    const session = await auth();
    if (!session?.user?.id) return jsonError("Nicht angemeldet", 401);
    const { id } = await params;
    const body = (await req.json().catch(() => ({}))) as { rotate?: unknown };
    const issued =
      body.rotate === true
        ? await rotateWearableCredential({
            userId: session.user.id,
            connectionId: id,
          })
        : await issueWearableCredential({
            userId: session.user.id,
            connectionId: id,
          });
    return jsonOk({
      token: issued.raw,
      once: true,
    });
  } catch (error) {
    if (error instanceof CredentialDeniedError) return jsonError(error.message, 403);
    return handleApiError(error);
  }
}
