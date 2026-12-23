import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { chatMessageSchema } from "@/lib/validations";
import { logAIUsage } from "@/lib/openai";
import {
  CoachProviderError,
  isCoachProviderConfigured,
  runNexformCoach,
} from "@/lib/ai/coach-client";
import {
  COACH_DAILY_MESSAGE_LIMIT,
  coachDailyLimitReached,
  loadCoachBaseBrief,
} from "@/lib/ai/coach-tools";
import { rateLimit } from "@/lib/security/rate-limit";
import { rateLimitAiUsage } from "@/lib/security/ai-rate-limit";
import { jsonOk, jsonError, handleApiError } from "@/lib/api-response";
import { buildSelectiveCoachContext } from "@/lib/coach-context-engine";
import type { CoachAction, CoachContextMode } from "@/lib/coach-actions";
import { generateLocalCoachReply } from "@/lib/coach-engine";
import { resolveCoachTurn } from "@/lib/coach-engine/resolve";
import { titleFromFirstMessage } from "@/lib/coach-chats";
import { messagesWithoutHealthSummary } from "@/lib/wearables/coach-health";
import { loadInternalCoachHealth } from "@/lib/wearables/coach-health-load";

const MAX_HISTORY_MESSAGES = 10;
const MAX_HISTORY_CHARS = 900;

function trimHistoryContent(content: string): string {
  if (content.length <= MAX_HISTORY_CHARS) return content;
  return `${content.slice(0, MAX_HISTORY_CHARS)}…`;
}

function sseLocalReply(opts: {
  chatId: string;
  mode: CoachContextMode;
  actions: CoachAction[];
  message: string;
}) {
  const encoder = new TextEncoder();
  const { chatId, mode, actions, message } = opts;
  const readable = new ReadableStream({
    start(controller) {
      controller.enqueue(
        encoder.encode(
          `data: ${JSON.stringify({ type: "meta", chatId, mode, actions })}\n\n`
        )
      );
      // Deliver in a few chunks for progressive UI — no artificial delay.
      const chunkSize = Math.max(80, Math.ceil(message.length / 4));
      for (let i = 0; i < message.length; i += chunkSize) {
        const text = message.slice(i, i + chunkSize);
        controller.enqueue(
          encoder.encode(
            `data: ${JSON.stringify({ type: "delta", text })}\n\n`
          )
        );
      }
      controller.enqueue(
        encoder.encode(
          `data: ${JSON.stringify({
            type: "done",
            message,
            actions,
            mode,
            source: "local-engine",
          })}\n\n`
        )
      );
      controller.close();
    },
  });
  return new Response(readable, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}

async function prepareChat(
  userId: string,
  message: string,
  chatId?: string,
  contextMode?: CoachContextMode
) {
  const [{ contextText, mode, actions }, health] = await Promise.all([
    buildSelectiveCoachContext(userId, message, contextMode ?? null),
    loadInternalCoachHealth(userId),
  ]);

  let chat = chatId
    ? await prisma.aIChat.findFirst({
        where: { id: chatId, userId },
        include: {
          messages: {
            orderBy: { createdAt: "desc" },
            take: MAX_HISTORY_MESSAGES,
          },
        },
      })
    : null;

  if (!chat) {
    chat = await prisma.aIChat.create({
      data: {
        userId,
        title: titleFromFirstMessage(message),
        messages: {
          create: { role: "user", content: message },
        },
      },
      include: { messages: true },
    });
  } else {
    await prisma.aIChatMessage.create({
      data: { chatId: chat.id, role: "user", content: message },
    });
    // Keep updatedAt fresh for list sorting
    await prisma.aIChat.update({
      where: { id: chat.id },
      data: { updatedAt: new Date() },
    });
  }

  const history = [...chat.messages]
    .reverse()
    .map((m) => ({
      role: m.role as "user" | "assistant",
      content: trimHistoryContent(m.content),
    }));
  if (chatId) {
    history.push({ role: "user", content: message });
  }

  return {
    chatId: chat.id,
    mode,
    actions,
    contextText,
    history,
    healthSummary: health.internalText,
  };
}

async function persistAssistant(
  chatId: string,
  content: string,
  tokens: number,
  userId: string,
  endpoint: string,
  model: string
) {
  const trimmed = content.trim();
  if (!trimmed) return;
  await prisma.aIChatMessage.create({
    data: { chatId, role: "assistant", content: trimmed, tokens },
  });
  await prisma.aIChat.update({
    where: { id: chatId },
    data: { updatedAt: new Date() },
  });
  await logAIUsage(userId, endpoint, tokens, model);
}

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) return jsonError("Nicht angemeldet", 401);
    const chats = await prisma.aIChat.findMany({
      where: { userId: session.user.id },
      include: { messages: { orderBy: { createdAt: "desc" }, take: 12 } },
      orderBy: { updatedAt: "desc" },
      take: 1,
    });
    const latest = chats[0];
    return jsonOk({
      chatId: latest?.id,
      messages:
        latest?.messages
          .slice()
          .reverse()
          .map((m) => ({ role: m.role, content: m.content })) ?? [],
    });
  } catch (e) {
    return handleApiError(e);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) return jsonError("Nicht angemeldet", 401);

    const guest = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { isGuest: true },
    });
    const perMinute = guest?.isGuest ? 8 : 30;
    const memoryLimit = rateLimit(`coach:${session.user.id}`, perMinute, 60_000);
    const durableLimit = await rateLimitAiUsage(
      session.user.id,
      ["chat", "chat-stream"],
      perMinute,
      60_000
    );
    if (!memoryLimit.success || !durableLimit.success) {
      return jsonError(
        guest?.isGuest
          ? "Gast-Limit erreicht — bitte Konto erstellen für mehr Coach-Anfragen."
          : "Rate limit erreicht",
        429
      );
    }

    const body = await req.json();
    const parsed = chatMessageSchema.safeParse(body);
    if (!parsed.success) return jsonError("Ungültige Nachricht");

    if (await coachDailyLimitReached(session.user.id)) {
      return jsonError(
        `Tageslimit erreicht: maximal ${COACH_DAILY_MESSAGE_LIMIT} Coach-Nachrichten pro Tag. Morgen kannst du wieder fragen.`,
        429
      );
    }

    const streamRequested =
      parsed.data.stream === true ||
      req.headers.get("accept")?.includes("text/event-stream");

    const { chatId, mode, actions, contextText, history, healthSummary } =
      await prepareChat(
        session.user.id,
        parsed.data.message,
        parsed.data.chatId,
        parsed.data.contextMode as CoachContextMode | undefined
      );

    if (isCoachProviderConfigured()) {
      try {
        const baseContext = await loadCoachBaseBrief(session.user.id);
        let locale: "de" | "en" = "de";
        try {
          const profile = await prisma.profile.findUnique({
            where: { userId: session.user.id },
            select: { locale: true },
          });
          if (profile?.locale === "en") locale = "en";
        } catch {
          locale = "de";
        }
        const ai = await runNexformCoach({
          userId: session.user.id,
          history: messagesWithoutHealthSummary(history, healthSummary),
          baseContext,
          locale,
        });
        await persistAssistant(
          chatId,
          ai.content,
          ai.tokens,
          session.user.id,
          "chat-ai",
          ai.model
        );
        if (streamRequested) {
          return sseLocalReply({
            chatId,
            mode,
            actions,
            message: ai.content,
          });
        }
        return jsonOk({
          chatId,
          message: ai.content,
          mode,
          actions,
          source: "ai-coach",
        });
      } catch (error) {
        const status = error instanceof CoachProviderError ? error.status : 502;
        const message =
          error instanceof CoachProviderError
            ? error.message
            : "Der KI-Coach ist gerade nicht erreichbar. Bitte später erneut versuchen.";
        console.error("[coach/chat] provider", status);
        return jsonError(message, status);
      }
    }

    const resolved = await resolveCoachTurn({
      userId: session.user.id,
      message: parsed.data.message,
      history,
      contextText,
    });
    const local = generateLocalCoachReply({
      message: parsed.data.message,
      contextText,
      history,
      hint: (parsed.data.contextMode as CoachContextMode | undefined) ?? mode,
      actions,
      healthSummary,
      directAnswer: resolved.directAnswer,
    });
    await persistAssistant(
      chatId,
      local.message,
      Math.ceil(local.message.length / 4),
      session.user.id,
      "chat-local",
      "local-engine"
    );
    if (streamRequested) {
      return sseLocalReply({
        chatId,
        mode: local.mode,
        actions: local.actions,
        message: local.message,
      });
    }
    return jsonOk({
      chatId,
      message: local.message,
      mode: local.mode,
      actions: local.actions,
      source: "local-engine",
    });
  } catch (e) {
    return handleApiError(e);
  }
}
