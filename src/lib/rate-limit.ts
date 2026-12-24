import "server-only";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

type RateLimitResult = { allowed: boolean; remaining: number; resetAt: number };
const localBuckets = new Map<string, { count: number; resetAt: number }>();
const localNonces = new Map<string, number>();
const limits = new Map<string, Ratelimit>();
let redis: Redis | null | undefined;

function redisClient() {
  if (redis !== undefined) return redis;
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  redis = url && token ? new Redis({ url, token }) : null;
  return redis;
}

function localLimit(key: string, limit: number, windowMs: number): RateLimitResult {
  const now = Date.now();
  const current = localBuckets.get(key);
  if (!current || current.resetAt <= now) {
    localBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: limit - 1, resetAt: now + windowMs };
  }
  current.count += 1;
  return { allowed: current.count <= limit, remaining: Math.max(0, limit - current.count), resetAt: current.resetAt };
}

export async function rateLimit(key: string, limit = 60, windowMs = 60_000): Promise<RateLimitResult> {
  const client = redisClient();
  if (!client) {
    if (process.env.NODE_ENV === "production") return { allowed: false, remaining: 0, resetAt: Date.now() + windowMs };
    return localLimit(key, limit, windowMs);
  }

  const windowSeconds = Math.max(1, Math.ceil(windowMs / 1000));
  const limiterKey = `${limit}:${windowSeconds}`;
  let limiter = limits.get(limiterKey);
  if (!limiter) {
    limiter = new Ratelimit({ redis: client, limiter: Ratelimit.slidingWindow(limit, `${windowSeconds} s`), prefix: "orbitdesk:ratelimit" });
    limits.set(limiterKey, limiter);
  }
  try {
    const result = await limiter.limit(key);
    return { allowed: result.success, remaining: result.remaining, resetAt: result.reset };
  } catch {
    if (process.env.NODE_ENV === "production") return { allowed: false, remaining: 0, resetAt: Date.now() + windowMs };
    return localLimit(key, limit, windowMs);
  }
}

function clientAddress(request: Request) {
  // Vercel overwrites x-vercel-forwarded-for at its edge. On other hosts, configure a
  // trusted proxy and ensure it strips client-supplied forwarding headers.
  const forwarded = request.headers.get("x-vercel-forwarded-for") ?? request.headers.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
}

export function rateLimitForRequest(request: Request, area: string, limit = 30) {
  return rateLimit(`${area}:${clientAddress(request)}`, limit);
}

export async function consumeWebhookNonce(nonce: string, ttlSeconds = 300): Promise<boolean | null> {
  const client = redisClient();
  if (!client) {
    if (process.env.NODE_ENV === "production") return null;
    const now = Date.now();
    for (const [key, expiresAt] of localNonces) if (expiresAt <= now) localNonces.delete(key);
    const key = `webhook:${nonce}`;
    if (localNonces.has(key)) return false;
    localNonces.set(key, now + ttlSeconds * 1000);
    return true;
  }
  try {
    return (await client.set(`orbitdesk:webhook-nonce:${nonce}`, "1", { nx: true, ex: ttlSeconds })) === "OK";
  } catch {
    return process.env.NODE_ENV === "production" ? null : false;
  }
}

export function resetRateLimitsForTests() {
  localBuckets.clear();
  localNonces.clear();
}
