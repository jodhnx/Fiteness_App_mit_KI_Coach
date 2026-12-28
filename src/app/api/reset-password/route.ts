import { NextRequest } from "next/server";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { resetRequestSchema, resetPasswordSchema } from "@/lib/validations";
import { rateLimit } from "@/lib/security/rate-limit";
import { jsonOk, jsonError } from "@/lib/api-response";
import { getServerAuthBaseUrl } from "@/lib/auth-redirect";
import { sendPasswordResetEmail } from "@/lib/email";

const HOUR_MS = 3_600_000;
const TOKEN_TTL_MS = HOUR_MS;
/** Same answer whether or not the account exists. */
const NEUTRAL_MESSAGE =
  "Falls zu dieser E-Mail ein Konto mit Passwort besteht, haben wir dir einen Link gesendet.";

const hashToken = (token: string) => crypto.createHash("sha256").update(token).digest("hex");

function clientIp(req: NextRequest) {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "anonymous";
}

async function redeem(token: string, password: string) {
  const tokenHash = hashToken(token);
  const passwordHash = await bcrypt.hash(password, 12);
  return prisma.$transaction(async (tx) => {
    const record = await tx.passwordResetToken.findUnique({
      where: { token: tokenHash },
      select: { id: true, userId: true, expiresAt: true },
    });
    if (!record || record.expiresAt < new Date()) return false;
    // The delete decides the winner, so parallel requests can use the token once.
    const claimed = await tx.passwordResetToken.deleteMany({ where: { id: record.id } });
    if (claimed.count !== 1) return false;
    const updated = await tx.user.updateMany({
      where: { id: record.userId, passwordHash: { not: null } },
      data: { passwordHash },
    });
    await tx.passwordResetToken.deleteMany({ where: { userId: record.userId } });
    return updated.count === 1;
  });
}

async function requestLink(email: string) {
  const user = await prisma.user.findFirst({
    where: { email: { equals: email, mode: "insensitive" } },
    select: { id: true, name: true, email: true, passwordHash: true },
  });
  // Google-only accounts keep their sign-in method.
  if (!user?.email || !user.passwordHash) return;
  const token = crypto.randomBytes(32).toString("hex");
  await prisma.$transaction([
    prisma.passwordResetToken.deleteMany({ where: { userId: user.id } }),
    prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        token: hashToken(token),
        expiresAt: new Date(Date.now() + TOKEN_TTL_MS),
      },
    }),
  ]);
  const url = `${getServerAuthBaseUrl()}/reset-password?token=${token}`;
  await sendPasswordResetEmail(user.email, user.name ?? "", url);
}

export async function POST(req: NextRequest) {
  const ip = clientIp(req);
  const body: unknown = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return jsonError("Ungültige Anfrage", 400);

  try {
    if ("token" in body) {
      if (!rateLimit(`reset-redeem:${ip}`, 10, HOUR_MS).success) {
        return jsonError("Zu viele Versuche. Bitte später erneut versuchen.", 429);
      }
      const parsed = resetPasswordSchema.safeParse(body);
      if (!parsed.success) {
        return jsonError(parsed.error.issues[0]?.message ?? "Ungültige Eingabe", 400);
      }
      if (!(await redeem(parsed.data.token, parsed.data.password))) {
        return jsonError("Der Link ist ungültig oder abgelaufen. Fordere einen neuen an.", 400);
      }
      return jsonOk({ message: "Passwort aktualisiert" });
    }

    const parsed = resetRequestSchema.safeParse(body);
    if (!parsed.success) return jsonError("Bitte gib eine gültige E-Mail-Adresse ein", 400);
    const email = parsed.data.email.trim().toLowerCase();
    const emailKey = hashToken(email).slice(0, 24);
    if (
      !rateLimit(`reset:${ip}`, 10, HOUR_MS).success ||
      !rateLimit(`reset-mail:${emailKey}`, 3, HOUR_MS).success
    ) {
      return jsonError("Zu viele Anfragen. Bitte in einer Stunde erneut versuchen.", 429);
    }
    try {
      await requestLink(email);
    } catch (error) {
      // The reason stays on the server. A different answer would reveal the account.
      console.error("[reset-password] mail failed", error instanceof Error ? error.name : "unknown");
    }
    return jsonOk({ message: NEUTRAL_MESSAGE });
  } catch (error) {
    console.error("[reset-password]", error instanceof Error ? error.name : "unknown");
    return jsonError("Das hat nicht geklappt. Bitte später erneut versuchen.", 500);
  }
}