import dns from "dns";
import { Db, MongoClient } from "mongodb";
import { env } from "./env.js";

dns.setServers(["1.1.1.1", "8.8.8.8"]);

let client: MongoClient | null = null;
let database: Db | null = null;

export const connectDB = async (): Promise<Db> => {
  try {
    if (!client || !database) {
      client = new MongoClient(env.MONGO_URI);
      await client.connect();
      database = client.db("moshiur_dev");
      console.log("MongoDB connected to moshiur_dev");
    }
    return database;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("MongoDB connection failed:", message);
    process.exit(1);
  }
};

export const getDB = (): Db => {
  if (!database) {
    throw new Error("Database not initialized. Call connectDB() first.");
  }
  return database;
};

export const closeDB = async (): Promise<void> => {
  if (client) {
    await client.close();
    client = null;
    database = null;
  }
};
