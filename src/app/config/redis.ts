import { Redis } from "ioredis";
import { env } from "./env.js";

let redis: Redis | null = null;

export function getRedisClient(): Redis | null {
  if (redis) return redis;
  if (!env.REDIS_URL) {
    console.warn("REDIS_URL not set. Redis caching is disabled.");
    return null;
  }
  try {
    redis = new Redis(env.REDIS_URL, {
      maxRetriesPerRequest: 3,
      enableReadyCheck: true,
      lazyConnect: true,
    });
    redis.on("error", (err) => {
      console.error("Redis error:", err.message);
    });
    redis.on("connect", () => {
      console.log("Redis connected successfully");
    });
    return redis;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("Failed to connect to Redis:", message);
    return null;
  }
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
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("Redis setCache error:", message);
  }
}

export async function deleteCache(key: string): Promise<void> {
  const client = getRedisClient();
  if (!client) return;
  try {
    await client.del(key);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("Redis deleteCache error:", message);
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
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("Redis deleteCachePattern error:", message);
  }
}
