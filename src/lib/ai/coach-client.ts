import OpenAI from "openai";
import {
  APIConnectionTimeoutError,
  RateLimitError,
} from "openai";
import type {
  ChatCompletionCreateParamsNonStreaming,
  ChatCompletionMessageParam,
  ChatCompletionTool,
} from "openai/resources/chat/completions";
import {
  COACH_FINAL_ANSWER_HINT,
  buildCoachSystemPrompt,
} from "@/lib/ai/coach-prompt";
import { executeCoachTool } from "@/lib/ai/coach-tools";

const DEFAULT_COMPAT_MODEL = "llama-3.3-70b-versatile";
const MAX_TOOL_ROUNDS = 4;
const MAX_HISTORY = 6;
const MAX_MESSAGE_CHARS = 500;
const MAX_TOOL_CHARS = 700;
const MAX_OUTPUT_TOKENS = 560;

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

/** Drops wrapping quotes Vercel sometimes stores around env values. */
function stripEnvQuotes(value: string | undefined): string {
  return (value ?? "")
    .trim()
    .replace(/^['"]+|['"]+$/g, "")
    .trim();
}

/** Reads AI_API_KEY / AI_BASE_URL / AI_MODEL. Falls back to OPENAI_API_KEY without logging secrets. */
export function coachProviderConfig(): ProviderConfig | null {
  const compatKey = stripEnvQuotes(process.env.AI_API_KEY);
  const openAiKey = process.env.OPENAI_API_KEY?.trim() ?? "";
  const apiKey = compatKey || openAiKey;
  if (!apiKey) return null;

  const baseURL = stripEnvQuotes(process.env.AI_BASE_URL) || undefined;
  const configuredModel = stripEnvQuotes(process.env.AI_MODEL);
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
  if (content.length <= MAX_MESSAGE_CHARS) return content;
  return `${content.slice(0, MAX_MESSAGE_CHARS)}…`;
}

function compactToolContent(payload: unknown): string {
  const limited = shrinkToolPayload(payload, 0);
  const text = JSON.stringify(limited);
  if (text.length <= MAX_TOOL_CHARS) return text;
  return `${text.slice(0, MAX_TOOL_CHARS)}…`;
}

function shrinkToolPayload(value: unknown, depth: number): unknown {
  if (depth > 3) return null;
  if (typeof value === "string") {
    return value.length <= 80 ? value : `${value.slice(0, 80)}…`;
  }
  if (Array.isArray(value)) {
    return value.slice(0, 4).map((item) => shrinkToolPayload(item, depth + 1));
  }
  if (!value || typeof value !== "object") return value;
  const next: Record<string, unknown> = {};
  for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
    if (key === "instructions" || key === "description" || key === "note") continue;
    next[key] = shrinkToolPayload(entry, depth + 1);
  }
  return next;
}

function retryAfterSeconds(error: unknown): number | null {
  if (!error || typeof error !== "object" || !("headers" in error)) return null;
  const headers = (error as { headers?: unknown }).headers;
  let raw: string | null = null;
  if (headers && typeof headers === "object" && "get" in headers) {
    const get = (headers as { get?: (name: string) => string | null }).get;
    raw = typeof get === "function" ? get.call(headers, "retry-after") : null;
  } else if (headers && typeof headers === "object") {
    const record = headers as Record<string, unknown>;
    const value = record["retry-after"] ?? record["Retry-After"];
    raw = typeof value === "string" ? value : null;
  }
  if (!raw) return null;
  const seconds = Number(raw);
  if (Number.isFinite(seconds)) return seconds;
  const at = Date.parse(raw);
  if (Number.isNaN(at)) return null;
  return Math.max(0, (at - Date.now()) / 1000);
}

function isRateLimited(error: unknown): boolean {
  return error instanceof RateLimitError || providerErrorFields(error).status === 429;
}

function providerErrorFields(error: unknown): {
  type: string;
  status: number | null;
  code: string | null;
  message: string;
} {
  const record =
    error && typeof error === "object"
      ? (error as Record<string, unknown>)
      : {};
  const nested =
    record.error && typeof record.error === "object"
      ? (record.error as Record<string, unknown>)
      : {};
  const status = typeof record.status === "number" ? record.status : null;
  const codeValue = [record.code, nested.code].find(
    (value) => typeof value === "string" && value.length > 0
  );
  const message =
    error instanceof Error
      ? error.message
      : typeof nested.message === "string"
        ? nested.message
        : "";
  return {
    type: error instanceof Error ? error.name : typeof error,
    status,
    code: typeof codeValue === "string" ? codeValue : null,
    message,
  };
}

function redactSecrets(text: string, secret?: string): string {
  let out = text;
  if (secret && secret.length >= 6) out = out.split(secret).join("[redacted]");
  return out.replace(
    /\b((?:gsk_|sk-|sk-proj-|Bearer\s+)[A-Za-z0-9_\-]{8,})/gi,
    "[redacted]"
  );
}

function logProviderError(error: unknown, apiKey?: string): void {
  const fields = providerErrorFields(error);
  console.error("[coach] provider", {
    type: fields.type,
    status: fields.status,
    code: fields.code,
    message: redactSecrets(fields.message, apiKey).slice(0, 300),
  });
}

function isToolUseFailed(error: unknown): boolean {
  const fields = providerErrorFields(error);
  if (fields.status !== 400) return false;
  return (
    fields.code === "tool_use_failed" ||
    /tool_use_failed/i.test(fields.message) ||
    /tool_use_failed/i.test(fields.code ?? "")
  );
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
  baseContext?: string;
  locale?: "de" | "en";
}): Promise<{ content: string; tokens: number; model: string }> {
  const client = getCoachClient();
  const config = coachProviderConfig();
  if (!client || !config) {
    throw new CoachProviderError(
      "Der KI-Coach ist gerade nicht erreichbar. Bitte später erneut versuchen.",
      502
    );
  }
  const api = client;
  const modelName = config.model;

  const history = input.history
    .filter((item) => item.role === "user" || item.role === "assistant")
    .slice(-MAX_HISTORY)
    .map((item) => ({
      role: item.role,
      content: trimContent(item.content),
    }));

  const messages: ChatCompletionMessageParam[] = [
    { role: "system", content: buildCoachSystemPrompt(input.baseContext ?? "", input.locale ?? "de") },
    ...history,
  ];

  let tokens = 0;
  let toolFallbackUsed = false;
  let rateLimitWaitUsed = false;

  function answerParams(
    extra: Omit<ChatCompletionCreateParamsNonStreaming, "model">
  ): ChatCompletionCreateParamsNonStreaming {
    return {
      temperature: 0.5,
      max_tokens: MAX_OUTPUT_TOKENS,
      max_completion_tokens: MAX_OUTPUT_TOKENS,
      reasoning_effort: "low",
      ...extra,
      model: modelName,
    };
  }

  async function createCompletion(body: ChatCompletionCreateParamsNonStreaming) {
    try {
      return await api.chat.completions.create(body);
    } catch (error) {
      const wait = retryAfterSeconds(error);
      if (
        !rateLimitWaitUsed &&
        isRateLimited(error) &&
        wait != null &&
        wait <= 5
      ) {
        rateLimitWaitUsed = true;
        await new Promise((resolve) => setTimeout(resolve, Math.ceil(wait * 1000)));
        return api.chat.completions.create(body);
      }
      const fields = providerErrorFields(error);
      if (
        fields.status === 400 &&
        /reasoning_effort|max_completion_tokens/i.test(fields.message)
      ) {
        const { reasoning_effort: _effort, max_completion_tokens: _cap, ...plain } = body;
        return api.chat.completions.create(plain);
      }
      throw error;
    }
  }

  async function finishWithoutTools(): Promise<string> {
    messages.push({ role: "system", content: COACH_FINAL_ANSWER_HINT });
    const response = await createCompletion(
      answerParams({ messages })
    );
    tokens += response.usage?.total_tokens ?? 0;
    const text = (response.choices[0]?.message?.content ?? "").trim();
    if (text) return text;
    return "Wobei soll ich dir konkret helfen: beim Essen heute oder beim nächsten Training? Dann mache ich dir einen klaren Vorschlag.";
  }

  try {
    for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
      let response;
      try {
        response = await createCompletion(
          answerParams({
            messages,
            tools: COACH_TOOLS,
            tool_choice: "auto",
            parallel_tool_calls: false,
          })
        );
      } catch (error) {
        if (toolFallbackUsed || !isToolUseFailed(error)) throw error;
        toolFallbackUsed = true;
        logProviderError(error, config.apiKey);
        const content = await finishWithoutTools();
        return { content, tokens, model: modelName };
      }
      tokens += response.usage?.total_tokens ?? 0;
      const message = response.choices[0]?.message;
      if (!message) break;

      const calls = message.tool_calls ?? [];
      if (calls.length === 0) {
        const content = (message.content ?? "").trim();
        if (content) return { content, tokens, model: modelName };
        break;
      }

      messages.push(message);
      for (const call of calls) {
        const name = toolCallName(call);
        const args = toolCallArguments(call);
        const payload =
          name == null
            ? { error: "Unbekanntes Tool" }
            : await executeCoachTool(name, args, input.userId);
        messages.push({
          role: "tool",
          tool_call_id: call.id,
          content: compactToolContent(payload),
        });
      }
    }
    const content = await finishWithoutTools();
    return { content, tokens, model: modelName };
  } catch (error) {
    logProviderError(error, config.apiKey);
    throw publicProviderError(error);
  }
}
