// Production Resilience, Input Sanitization & Safe URL Utilities

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const isValidUuid = (value: string): boolean => UUID_REGEX.test(value);

/**
 * Strips control characters, trims whitespace, and enforces a strict max length.
 */
export const sanitizeTextInput = (value: string, maxLength: number = 200): string => {
  const cleaned = Array.from(value)
    .filter((ch) => {
      const code = ch.charCodeAt(0);
      return (code >= 32 && code !== 127) || ch === '\n';
    })
    .join('');
  return cleaned.trim().slice(0, maxLength);
};

/**
 * Sanitizes search input for PostgREST `.or()` filters so special operators
 * like commas, parentheses, or dots cannot alter filter semantics.
 */
export const sanitizeSearchQuery = (value: string, maxLength: number = 40): string => {
  return value
    .replace(/[^a-zA-Z0-9 _-]/g, '')
    .trim()
    .slice(0, maxLength);
};

/**
 * Ensures dynamic image/link URLs only use safe http/https or relative paths.
 * Blocks javascript:, data:, vbscript:, and protocol-relative open redirects.
 */
export const sanitizeSafeUrl = (url: string | null | undefined): string => {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return '';
  }
  return '';
};

/**
 * Generates a cryptographically strong idempotency key for safe retries.
 */
export const generateIdempotencyKey = (prefix: string = 'req'): string => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
};

/**
 * Generates a cryptographically random 6-character alphanumeric room code.
 */
export const generateSecureRoomCode = (length: number = 6): string => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(length);
    crypto.getRandomValues(bytes);
    for (let i = 0; i < length; i++) {
      code += chars.charAt(bytes[i] % chars.length);
    }
    return code;
  }
  for (let i = 0; i < length; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
};

// Simple in-memory circuit breaker per endpoint key
interface BreakerState {
  failures: number;
  openUntil: number;
}

const circuitBreakers = new Map<string, BreakerState>();
const BREAKER_FAILURE_THRESHOLD = 4;
const BREAKER_COOLDOWN_MS = 30_000;

export interface FetchRetryOptions extends RequestInit {
  timeoutMs?: number;
  maxRetries?: number;
  circuitKey?: string;
}

/**
 * Fetch wrapper with strict timeout, exponential backoff retries on 5xx/network
 * failures, and a lightweight circuit breaker so failing upstreams fail fast.
 */
export const fetchWithResilience = async (
  url: string,
  options: FetchRetryOptions = {}
): Promise<Response> => {
  const {
    timeoutMs = 12_000,
    maxRetries = 2,
    circuitKey,
    ...fetchInit
  } = options;

  if (circuitKey) {
    const state = circuitBreakers.get(circuitKey);
    if (state && Date.now() < state.openUntil) {
      throw new Error('Service temporarily unavailable, please retry shortly');
    }
  }

  let lastError: unknown = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, {
        ...fetchInit,
        signal: controller.signal,
      });
      clearTimeout(timer);

      if (response.ok || (response.status >= 400 && response.status < 500 && response.status !== 429)) {
        if (circuitKey) {
          circuitBreakers.delete(circuitKey);
        }
        return response;
      }

      // Retryable 429 / 5xx status
      if (attempt < maxRetries) {
        const delayMs = Math.min(4000, 300 * Math.pow(2, attempt) + Math.floor(Math.random() * 150));
        await new Promise((resolve) => setTimeout(resolve, delayMs));
        continue;
      }

      if (circuitKey && response.status >= 500) {
        recordBreakerFailure(circuitKey);
      }
      return response;
    } catch (err) {
      clearTimeout(timer);
      lastError = err;

      if (attempt < maxRetries) {
        const delayMs = Math.min(4000, 300 * Math.pow(2, attempt) + Math.floor(Math.random() * 150));
        await new Promise((resolve) => setTimeout(resolve, delayMs));
        continue;
      }

      if (circuitKey) {
        recordBreakerFailure(circuitKey);
      }
    }
  }

  throw lastError instanceof Error ? lastError : new Error('Network request failed');
};

const recordBreakerFailure = (key: string): void => {
  const prev = circuitBreakers.get(key) ?? { failures: 0, openUntil: 0 };
  const failures = prev.failures + 1;
  circuitBreakers.set(key, {
    failures,
    openUntil: failures >= BREAKER_FAILURE_THRESHOLD ? Date.now() + BREAKER_COOLDOWN_MS : 0,
  });
};
