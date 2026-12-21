import OpenAI from "openai";
import {
  APIConnectionTimeoutError,
  RateLimitError,
} from "openai";
import type {
  ChatCompletionMessageParam,
  ChatCompletionTool,
} from "openai/resources/chat/completions";
import { NEXFORM_COACH_SYSTEM_PROMPT } from "@/lib/ai/coach-prompt";
import { executeCoachTool } from "@/lib/ai/coach-tools";

const DEFAULT_COMPAT_MODEL = "llama-3.3-70b-versatile";
const MAX_TOOL_ROUNDS = 4;
const MAX_HISTORY = 10;

export class CoachProviderError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "CoachProviderError";
    this.status = status;
  }
}

type ProviderConfig = {
  apiKey: string;
  baseURL?: string;
  model: string;
};

/** Reads AI_API_KEY / AI_BASE_URL / AI_MODEL. Falls back to OPENAI_API_KEY without logging secrets. */
export function coachProviderConfig(): ProviderConfig | null {
  const compatKey = process.env.AI_API_KEY?.trim() ?? "";
  const openAiKey = process.env.OPENAI_API_KEY?.trim() ?? "";
  const apiKey = compatKey || openAiKey;
  if (!apiKey) return null;

  const baseURL = process.env.AI_BASE_URL?.trim() || undefined;
  const configuredModel = process.env.AI_MODEL?.trim();
  const model =
    configuredModel || (compatKey ? DEFAULT_COMPAT_MODEL : "gpt-4o-mini");

  return { apiKey, baseURL, model };
}

export function isCoachProviderConfigured(): boolean {
  return coachProviderConfig() !== null;
}

let cached: { tag: string; client: OpenAI } | null = null;

function keyTag(apiKey: string): string {
  let hash = 0;
  for (let i = 0; i < apiKey.length; i++) {
    hash = (hash * 33 + apiKey.charCodeAt(i)) >>> 0;
  }
  return `${apiKey.length}:${hash.toString(16)}`;
}

export function getCoachClient(): OpenAI | null {
  const config = coachProviderConfig();
  if (!config) return null;
  const tag = `${keyTag(config.apiKey)}|${config.baseURL ?? ""}|${config.model}`;
  if (cached?.tag === tag) return cached.client;
  const client = new OpenAI({
    apiKey: config.apiKey,
    baseURL: config.baseURL,
    timeout: 20_000,
    maxRetries: 0,
  });
  cached = { tag, client };
  return client;
}

const COACH_TOOLS: ChatCompletionTool[] = [
  {
    type: "function",
    function: {
      name: "get_user_context",
      description:
        "Liest Profil und heutige Mahlzeiten der angemeldeten Person. Immer zuerst bei Zielen, Plänen und personalisierten Kalorien.",
      parameters: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
    },
  },
  {
    type: "function",
    function: {
      name: "search_foods",
      description:
        "Sucht echte Lebensmittel in der NEXFORM-Datenbank. Kurzer Suchbegriff, maximal 8 Treffer. Keine erfundenen Produkte.",
      parameters: {
        type: "object",
        properties: {
          query: { type: "string", description: "Kurzer Lebensmittelname, z. B. Topfen oder Haferflocken." },
        },
        required: ["query"],
        additionalProperties: false,
      },
    },
  },
  {
    type: "function",
    function: {
      name: "search_exercises",
      description:
        "Sucht echte Übungen. Kurzer Begriff oder Filter, nicht der ganze Nutzersatz. Maximal 8 Treffer.",
      parameters: {
        type: "object",
        properties: {
          query: { type: "string" },
          muscleGroup: { type: "string", description: "z. B. CHEST, BACK, LEGS oder Brust, Rücken." },
          equipment: { type: "string", description: "z. B. DUMBBELL, BARBELL oder Kurzhantel." },
          difficulty: { type: "string", description: "BEGINNER, INTERMEDIATE oder ADVANCED." },
        },
        additionalProperties: false,
      },
    },
  },
  {
    type: "function",
    function: {
      name: "calculate_meal_macros",
      description:
        "Rechnet Portionsmakros aus Datenbankwerten pro 100 g. Immer verwenden, nie selbst addieren.",
      parameters: {
        type: "object",
        properties: {
          items: {
            type: "array",
            items: {
              type: "object",
              properties: {
                name: { type: "string" },
                grams: { type: "number" },
                caloriesPer100g: { type: "number" },
                proteinPer100g: { type: "number" },
                carbsPer100g: { type: "number" },
                fatPer100g: { type: "number" },
              },
              required: [
                "name",
                "grams",
                "caloriesPer100g",
                "proteinPer100g",
                "carbsPer100g",
                "fatPer100g",
              ],
              additionalProperties: false,
            },
          },
        },
        required: ["items"],
        additionalProperties: false,
      },
    },
  },
];

function trimContent(content: string): string {
  if (content.length <= 900) return content;
  return `${content.slice(0, 900)}…`;
}

function publicProviderError(error: unknown): CoachProviderError {
  if (error instanceof CoachProviderError) return error;
  if (error instanceof RateLimitError) {
    return new CoachProviderError(
      "Der KI-Coach ist gerade ausgelastet. Bitte in ein paar Minuten erneut versuchen.",
      429
    );
  }
  if (
    error instanceof APIConnectionTimeoutError ||
    (error instanceof Error && /timeout|aborted|ETIMEDOUT/i.test(error.name))
  ) {
    return new CoachProviderError(
      "Die Antwort hat zu lange gedauert. Bitte erneut versuchen.",
      504
    );
  }
  const status =
    error && typeof error === "object" && "status" in error
      ? Number((error as { status?: number }).status)
      : NaN;
  if (status === 429) {
    return new CoachProviderError(
      "Der KI-Coach ist gerade ausgelastet. Bitte in ein paar Minuten erneut versuchen.",
      429
    );
  }
  return new CoachProviderError(
    "Der KI-Coach ist gerade nicht erreichbar. Bitte später erneut versuchen.",
    502
  );
}

function toolCallName(
  call: OpenAI.Chat.Completions.ChatCompletionMessageToolCall
): string | null {
  if (call.type !== "function") return null;
  const name = call.function.name;
  return name.length > 0 ? name : null;
}

function toolCallArguments(
  call: OpenAI.Chat.Completions.ChatCompletionMessageToolCall
): unknown {
  if (call.type !== "function") return {};
  try {
    return JSON.parse(call.function.arguments || "{}") as unknown;
  } catch {
    return { error: "Ungültige Tool-Argumente" };
  }
}

export async function runNexformCoach(input: {
  userId: string;
  history: { role: "user" | "assistant"; content: string }[];
}): Promise<{ content: string; tokens: number; model: string }> {
  const client = getCoachClient();
  const config = coachProviderConfig();
  if (!client || !config) {
    throw new CoachProviderError(
      "Der KI-Coach ist gerade nicht erreichbar. Bitte später erneut versuchen.",
      502
    );
  }

  const history = input.history
    .filter((item) => item.role === "user" || item.role === "assistant")
    .slice(-MAX_HISTORY)
    .map((item) => ({
      role: item.role,
      content: trimContent(item.content),
    }));

  const messages: ChatCompletionMessageParam[] = [
    { role: "system", content: NEXFORM_COACH_SYSTEM_PROMPT },
    ...history,
  ];

  let tokens = 0;

  try {
    for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
      const response = await client.chat.completions.create({
        model: config.model,
        messages,
        tools: COACH_TOOLS,
        tool_choice: "auto",
        temperature: 0.4,
        max_tokens: 900,
      });
      tokens += response.usage?.total_tokens ?? 0;
      const message = response.choices[0]?.message;
      if (!message) break;

      const calls = message.tool_calls ?? [];
      if (calls.length === 0) {
        const content = (message.content ?? "").trim();
        return {
          content:
            content ||
            "Ich habe in den vorhandenen Daten keine ausreichende Grundlage für eine konkrete Antwort gefunden.",
          tokens,
          model: config.model,
        };
      }

      messages.push(message);
      for (const call of calls) {
        const name = toolCallName(call);
        const args = toolCallArguments(call);
        const payload =
          name == null
            ? { error: "Unbekanntes Tool" }
            : await executeCoachTool(name, args, input.userId);
        const serialized = JSON.stringify(payload);
        messages.push({
          role: "tool",
          tool_call_id: call.id,
          content:
            serialized.length > 6000
              ? `${serialized.slice(0, 6000)}…`
              : serialized,
        });
      }
    }
  } catch (error) {
    console.error(
      "[coach] provider",
      error instanceof RateLimitError
        ? 429
        : error instanceof APIConnectionTimeoutError
          ? "timeout"
          : "failed"
    );
    throw publicProviderError(error);
  }

  return {
    content:
      "Ich konnte die Frage mit den vorhandenen Daten nicht in einem Schritt beantworten. Bitte formuliere sie kürzer.",
    tokens,
    model: config.model,
  };
}
