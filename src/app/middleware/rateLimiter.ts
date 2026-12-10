import type { NextFunction, Request, Response } from "express";
import rateLimit, {
  type IncrementResponse,
  type Store,
  MemoryStore,
} from "express-rate-limit";
import { getRedisClient } from "../config/redis.js";

/**
 * Distributed rate-limit store backed by Redis when available, falling back
 * transparently to an in-memory store if Redis is disconnected.
 */
class HybridRedisStore implements Store {
  private windowMs = 15 * 60 * 1000;
  readonly prefix: string;
  private readonly fallback = new MemoryStore();

  constructor(prefix: string) {
    this.prefix = prefix;
  }

  init(options: { windowMs: number }): void {
    this.windowMs = options.windowMs;
    this.fallback.init(options as Parameters<MemoryStore["init"]>[0]);
  }

  async increment(key: string): Promise<IncrementResponse> {
    const client = getRedisClient();
    if (!client) {
      return this.fallback.increment(key);
    }

    const redisKey = `rl:${this.prefix}:${key}`;
    try {
      const results = await client
        .multi()
        .incr(redisKey)
        .pttl(redisKey)
        .exec();

      const hits = Number(results?.[0]?.[1] ?? 1);
      let ttlMs = Number(results?.[1]?.[1] ?? -1);

      if (ttlMs < 0) {
        await client.pexpire(redisKey, this.windowMs);
        ttlMs = this.windowMs;
      }

      return {
        totalHits: hits,
        resetTime: new Date(Date.now() + ttlMs),
      };
    } catch {
      return this.fallback.increment(key);
    }
  }

  async decrement(key: string): Promise<void> {
    const client = getRedisClient();
    if (!client) {
      return this.fallback.decrement(key);
    }
    try {
      await client.decr(`rl:${this.prefix}:${key}`);
    } catch {
      await this.fallback.decrement(key);
    }
  }

  async resetKey(key: string): Promise<void> {
    const client = getRedisClient();
    if (!client) {
      return this.fallback.resetKey(key);
    }
    try {
      await client.del(`rl:${this.prefix}:${key}`);
    } catch {
      await this.fallback.resetKey(key);
    }
  }
}

export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 150,
  standardHeaders: true,
  legacyHeaders: false,
  store: new HybridRedisStore("api"),
  skip: (req) => req.method === "OPTIONS",
  message: {
    success: false,
    message: "Too many requests from this IP, please try again after 15 minutes.",
  },
});

export const writeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  store: new HybridRedisStore("write"),
  skip: (req) =>
    req.method === "GET" || req.method === "HEAD" || req.method === "OPTIONS",
  message: {
    success: false,
    message: "Too many write requests from this IP. Please slow down and try again later.",
  },
});

export const strictLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  store: new HybridRedisStore("strict"),
  skip: (req) => req.method === "OPTIONS",
  message: {
    success: false,
    message: "You have exceeded the maximum number of attempts. Please try again later.",
  },
});

export function apiWriteGuard(req: Request, res: Response, next: NextFunction): void {
  if (req.method === "GET" || req.method === "HEAD" || req.method === "OPTIONS") {
    next();
    return;
  }
  writeLimiter(req, res, next);
}
