import { MongoClient, Db } from "mongodb";
import { config } from "./index";

// ─── Shared native MongoDB client ───────────────────────────────────────────
// Better Auth's MongoDB adapter needs a connected `Db` handle. We create one
// native client here and reuse it both for Better Auth and (optionally) the
// Mongoose connection so the app opens a single Mongo connection pool.
//
// NOTE: `client.db(name)` returns a valid `Db` handle immediately — the actual
// network connection is established lazily on first operation — which is why
// it is safe to pass to the Better Auth adapter at module-load time.
export const mongoClient = new MongoClient(config.mongo.uri);

export const DB_NAME = "smartrecipe";
export const mongoDb: Db = mongoClient.db(DB_NAME);

export async function connectMongoClient(): Promise<void> {
  await mongoClient.connect();
}
