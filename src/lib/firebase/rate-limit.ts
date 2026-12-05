import "server-only";

import { createHash } from "node:crypto";
import type { NextRequest } from "next/server";
import { getRedis } from "@/lib/cache";

export type RateLimitResult =
  | { allowed: true; remaining: number; resetIn: number }
  | { allowed: false; remaining: 0; resetIn: number; reason?: "unavailable" };

function hash(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

/**
 * Resolve the client address using the headers set by the hosting edge.
 * x-real-ip is preferred; x-forwarded-for is a fallback for local/proxy setups.
 * The address is hashed before it is used in a Redis key.
 */
export function getRateLimitIdentifier(request: NextRequest): string {
  const realIp = request.headers.get("x-real-ip")?.trim();
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const address = realIp || forwarded || "unknown";
  return hash(address);
}

/**
 * Redis-backed fixed-window limiter. Production fails closed if Redis is missing
 * or unavailable; local development remains usable without Redis.
 */
export async function enforceRateLimit(options: {
  key: string;
  limit: number;
  windowSeconds: number;
}): Promise<RateLimitResult> {
  const { key, limit, windowSeconds } = options;
  if (!key || !Number.isInteger(limit) || limit < 1 || !Number.isInteger(windowSeconds) || windowSeconds < 1) {
    throw new Error("Invalid rate-limit configuration.");
  }

  const redis = getRedis();
  if (!redis) {
    if (process.env.NODE_ENV !== "production") {
      return { allowed: true, remaining: limit, resetIn: 0 };
    }
    return { allowed: false, remaining: 0, resetIn: windowSeconds, reason: "unavailable" };
  }

  try {
    const redisKey = `security:ratelimit:${hash(key)}`;
    const count = await redis.incr(redisKey);
    if (count === 1) await redis.expire(redisKey, windowSeconds);
    const ttl = await redis.ttl(redisKey);
    const resetIn = ttl > 0 ? ttl : windowSeconds;

    if (count > limit) {
      return { allowed: false, remaining: 0, resetIn };
    }

    return { allowed: true, remaining: Math.max(0, limit - count), resetIn };
  } catch (error) {
    console.error("[security-rate-limit] Redis operation failed:", error);
    if (process.env.NODE_ENV !== "production") {
      return { allowed: true, remaining: limit, resetIn: 0 };
    }
    return { allowed: false, remaining: 0, resetIn: windowSeconds, reason: "unavailable" };
  }
}

export function rateLimitResponse(result: Extract<RateLimitResult, { allowed: false }>) {
  if (result.reason === "unavailable") {
    return Response.json(
      { error: "Service temporarily unavailable. Please try again shortly." },
      { status: 503, headers: { "Cache-Control": "no-store", "Retry-After": String(result.resetIn) } },
    );
  }

  return Response.json(
    { error: "Too many requests. Please try again later." },
    {
      status: 429,
      headers: {
        "Cache-Control": "no-store",
        "Retry-After": String(result.resetIn),
        "X-RateLimit-Remaining": "0",
      },
    },
  );
}
