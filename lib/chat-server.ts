import { cleanViewingSlug } from "./chat-public";

const DEFAULT_MODEL = "google/gemini-2.5-flash-lite";
const MODEL_ID = /^[a-z0-9][a-z0-9._-]*\/[a-z0-9][a-z0-9._:-]{1,96}$/i;

type Env = Record<string, string | undefined>;

/** True when AI Gateway can authenticate: API key, or OIDC on Vercel. */
export function chatConfigured(env: Env = process.env): boolean {
  if (env.AI_GATEWAY_API_KEY?.trim()) return true;
  if (env.VERCEL_OIDC_TOKEN?.trim()) return true;
  return env.VERCEL === "1";
}

export function chatModel(env: Env = process.env): string {
  const raw = env.AI_GATEWAY_MODEL?.trim() ?? "";
  if (!raw || raw.length > 120 || !MODEL_ID.test(raw)) return DEFAULT_MODEL;
  return raw;
}

export function chatClientIp(headers: { get(name: string): string | null }): string {
  const real = headers.get("x-real-ip")?.trim();
  if (real) return real.slice(0, 64);
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  return "unknown";
}

export function chatOriginAllowed(request: { headers: { get(name: string): string | null } }): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  let sent: URL;
  try {
    sent = new URL(origin);
  } catch {
    return false;
  }
  const host = (request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? "")
    .split(",")[0]
    ?.trim();
  return Boolean(host) && sent.host === host;
}

export function chatViewingSlug(value: unknown): string {
  return cleanViewingSlug(value);
}

type Hit = { at: number };
const buckets = new Map<string, Hit[]>();

export function resetChatRateLimits(): void {
  buckets.clear();
}

function take(key: string, limit: number, windowMs: number, now: number): { ok: boolean; retryAfterSec: number } {
  const prev = (buckets.get(key) ?? []).filter((hit) => now - hit.at < windowMs);
  if (prev.length >= limit) {
    buckets.set(key, prev);
    const retryAfterSec = Math.max(1, Math.ceil((prev[0].at + windowMs - now) / 1000));
    return { ok: false, retryAfterSec };
  }
  prev.push({ at: now });
  buckets.set(key, prev);
  if (buckets.size > 4000) {
    const oldest = buckets.keys().next().value;
    if (oldest) buckets.delete(oldest);
  }
  return { ok: true, retryAfterSec: 0 };
}

/** Per-instance limit: 8 replies / minute and 24 / 10 minutes for one IP. */
export function rateLimitChat(ip: string, now = Date.now()): { ok: boolean; retryAfterSec: number } {
  const id = ip.trim().slice(0, 64) || "unknown";
  const burst = take(`chat:${id}:b`, 8, 60_000, now);
  if (!burst.ok) return burst;
  return take(`chat:${id}:w`, 24, 10 * 60_000, now);
}
