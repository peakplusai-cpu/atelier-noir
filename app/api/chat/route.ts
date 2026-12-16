import {
  convertToModelMessages,
  streamText,
  type UIMessage,
} from "ai";
import { buildChatInstructions, sanitizeTurns } from "@/lib/chat-public";
import {
  chatClientIp,
  chatConfigured,
  chatModel,
  chatOriginAllowed,
  chatViewingSlug,
  rateLimitChat,
} from "@/lib/chat-server";
import { getSettings } from "@/lib/settings";
import { getStore } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

const MAX_BODY_BYTES = 24_000;
const FALLBACK = "目前無法回答，請改由顧問 LINE 協助。";

function jsonError(status: number, extra?: HeadersInit): Response {
  return Response.json(
    { error: FALLBACK },
    {
      status,
      headers: {
        "cache-control": "private, no-store",
        ...(extra ? Object.fromEntries(new Headers(extra).entries()) : {}),
      },
    }
  );
}

async function readJson(request: Request): Promise<unknown> {
  const advertised = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(advertised) && advertised > MAX_BODY_BYTES) {
    throw new Error("large");
  }
  if (!request.body) throw new Error("empty");
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (!value) continue;
    total += value.byteLength;
    if (total > MAX_BODY_BYTES) {
      await reader.cancel();
      throw new Error("large");
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  const text = new TextDecoder().decode(bytes);
  if (!text.trim()) throw new Error("empty");
  return JSON.parse(text) as unknown;
}

export function GET() {
  return Response.json(
    { enabled: chatConfigured() },
    { headers: { "cache-control": "private, no-store" } }
  );
}

export async function POST(request: Request) {
  if (!chatOriginAllowed(request)) return jsonError(403);

  const advertised = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(advertised) && advertised > MAX_BODY_BYTES) return jsonError(413);

  const limit = rateLimitChat(chatClientIp(request.headers));
  if (!limit.ok) return jsonError(429, { "retry-after": String(limit.retryAfterSec) });

  if (!chatConfigured()) return jsonError(503);

  let payload: unknown;
  try {
    payload = await readJson(request);
  } catch (error) {
    const large = error instanceof Error && error.message === "large";
    return jsonError(large ? 413 : 400);
  }

  const record = payload && typeof payload === "object" ? (payload as Record<string, unknown>) : null;
  const parsed = sanitizeTurns(record?.messages);
  if (!parsed.ok) return jsonError(parsed.reason === "long" ? 413 : 400);

  let store: Awaited<ReturnType<typeof getStore>>;
  let settings: Awaited<ReturnType<typeof getSettings>>;
  try {
    [store, settings] = await Promise.all([getStore(), getSettings()]);
  } catch {
    console.error("chat inventory unavailable");
    return jsonError(503);
  }

  const uiMessages: UIMessage[] = parsed.turns.map((turn, index) => ({
    id: `c${index}`,
    role: turn.role,
    parts: [{ type: "text", text: turn.text }],
  }));

  try {
    const messages = await convertToModelMessages(uiMessages);
    const result = streamText({
      model: chatModel(),
      instructions: buildChatInstructions({
        cars: store.cars.filter((car) => car.published),
        staff: [...store.staff].sort((a, b) => a.sortOrder - b.sortOrder),
        instagram: settings.instagram,
        viewingSlug: chatViewingSlug(record?.viewingSlug),
      }),
      messages,
      maxOutputTokens: 600,
      temperature: 0.2,
      reasoning: "none",
      maxRetries: 1,
      timeout: { totalMs: 20_000, firstChunkMs: 12_000 },
    });

    return result.toUIMessageStreamResponse({
      sendReasoning: false,
      onError: () => FALLBACK,
    });
  } catch (error) {
    console.error("chat request failed", error instanceof Error ? error.name : "Error");
    return jsonError(502);
  }
}
