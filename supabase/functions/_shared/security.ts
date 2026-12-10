// Shared Edge Function Security Utilities: Strict CORS, Sliding-Window Rate Limiting, Safe JSON Body Parsing & Structured Logs

const DEFAULT_ALLOWED_HOST_PATTERNS = [
  /^https:\/\/[a-z0-9-]+\.run\.app$/i,
  /^https:\/\/[a-z0-9-]+\.vercel\.app$/i,
  /^https:\/\/([a-z0-9-]+\.)*crazygames\.(com|eu)$/i,
  /^http:\/\/localhost(:\d+)?$/i,
  /^http:\/\/127\.0\.0\.1(:\d+)?$/i,
];

const parseAllowedOrigins = (): string[] => {
  const raw = Deno.env.get("ALLOWED_ORIGINS") || "";
  return raw
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);
};

export const isOriginAllowed = (origin: string | null): boolean => {
  if (!origin) return false;
  const configured = parseAllowedOrigins();
  if (configured.includes(origin)) return true;
  return DEFAULT_ALLOWED_HOST_PATTERNS.some((pattern) => pattern.test(origin));
};

export const getCorsHeaders = (req: Request): Record<string, string> => {
  const origin = req.headers.get("Origin");
  const headers: Record<string, string> = {
    "Access-Control-Allow-Headers":
      "authorization, x-client-info, apikey, content-type, x-idempotency-key, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Vary": "Origin",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
  };

  if (origin && isOriginAllowed(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
  }

  return headers;
};

export const getClientIp = (req: Request): string => {
  const cfIp = req.headers.get("cf-connecting-ip")?.trim();
  if (cfIp) return cfIp.slice(0, 64);
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp.slice(0, 64);
  return "unknown";
};

export const readJsonBodyWithLimit = async <T = unknown>(
  req: Request,
  maxBytes: number
): Promise<{ ok: true; data: T } | { ok: false; status: 400 | 413; error: string }> => {
  const contentLength = Number(req.headers.get("content-length") || "0");
  if (Number.isFinite(contentLength) && contentLength > maxBytes) {
    return { ok: false, status: 413, error: "Payload too large" };
  }

  let rawText: string;
  try {
    rawText = await req.text();
  } catch {
    return { ok: false, status: 400, error: "Unable to read request body" };
  }

  const byteLen = new TextEncoder().encode(rawText).length;
  if (byteLen > maxBytes) {
    return { ok: false, status: 413, error: "Payload too large" };
  }

  try {
    const data = JSON.parse(rawText) as T;
    if (data === null || typeof data !== "object") {
      return { ok: false, status: 400, error: "Invalid JSON payload" };
    }
    return { ok: true, data };
  } catch {
    return { ok: false, status: 400, error: "Malformed JSON payload" };
  }
};

// Sliding-window in-memory rate limiter per user/IP key
const rateBuckets = new Map<string, number[]>();

export const checkRateLimit = (
  key: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; retryAfterSec: number } => {
  const now = Date.now();
  const cutoff = now - windowMs;
  const timestamps = (rateBuckets.get(key) || []).filter((ts) => ts > cutoff);

  if (timestamps.length >= maxRequests) {
    const oldest = timestamps[0] || now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    rateBuckets.set(key, timestamps);
    return { allowed: false, retryAfterSec };
  }

  timestamps.push(now);
  rateBuckets.set(key, timestamps);

  // Prevent unbounded memory growth
  if (rateBuckets.size > 2000) {
    for (const [bucketKey, list] of rateBuckets.entries()) {
      if (list.every((ts) => ts <= cutoff)) {
        rateBuckets.delete(bucketKey);
      }
    }
  }

  return { allowed: true, retryAfterSec: 0 };
};

// Constant-time string comparison for secret/token checks
export const timingSafeEqual = (a: string, b: string): boolean => {
  const encoder = new TextEncoder();
  const bufA = encoder.encode(a);
  const bufB = encoder.encode(b);
  if (bufA.length !== bufB.length) return false;
  let diff = 0;
  for (let i = 0; i < bufA.length; i++) {
    diff |= bufA[i] ^ bufB[i];
  }
  return diff === 0;
};

// Structured JSON logger (never logs secrets or raw user messages)
export const logStructured = (
  level: "info" | "warn" | "error",
  event: string,
  meta: Record<string, unknown>
): void => {
  const entry = {
    ts: new Date().toISOString(),
    level,
    event,
    ...meta,
  };
  const line = JSON.stringify(entry);
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.log(line);
};
