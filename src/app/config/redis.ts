import { Redis } from "ioredis";
import { env } from "./env.js";

let redis: Redis | null = null;
let redisReady = false;
let initAttempted = false;

export function getRedisClient(): Redis | null {
  if (!env.REDIS_URL) {
    return null;
  }
  if (!initAttempted) {
    initAttempted = true;
    try {
      redis = new Redis(env.REDIS_URL, {
        maxRetriesPerRequest: 0,
        enableOfflineQueue: false,
        connectTimeout: 500,
        retryStrategy: () => null,
      });
      redis.on("ready", () => {
        redisReady = true;
        console.log("Redis connected successfully");
      });
      redis.on("error", () => {
        redisReady = false;
      });
      redis.on("close", () => {
        redisReady = false;
      });
    } catch {
      redisReady = false;
      redis = null;
    }
  }
  return redisReady ? redis : null;
}

export async function getCache<T>(key: string): Promise<T | null> {
  const client = getRedisClient();
  if (!client) return null;
  try {
    const data = await client.get(key);
    if (!data) return null;
    return JSON.parse(data) as T;
  } catch {
    return null;
  }
}

export async function setCache<T>(key: string, value: T, ttlSeconds = 300): Promise<void> {
  const client = getRedisClient();
  if (!client) return;
  try {
    await client.setex(key, ttlSeconds, JSON.stringify(value));
  } catch {
    // Ignore cache write errors
  }
}

export async function deleteCache(key: string): Promise<void> {
  const client = getRedisClient();
  if (!client) return;
  try {
    await client.del(key);
  } catch {
    // Ignore cache delete errors
  }
}

export async function deleteCachePattern(pattern: string): Promise<void> {
  const client = getRedisClient();
  if (!client) return;
  try {
    const keys = await client.keys(pattern);
    if (keys.length > 0) {
      await client.del(...keys);
    }
  } catch {
    // Ignore cache pattern delete errors
  }
}
