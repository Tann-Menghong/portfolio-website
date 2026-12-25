import "server-only";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { createClient } from "@libsql/client";
import { sql } from "drizzle-orm";
import { drizzle, type LibSQLDatabase } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import { databaseLocation } from "./location";
import * as schema from "./schema";
import { seed } from "./seed";

export type Db = LibSQLDatabase<typeof schema>;

async function open(): Promise<Db> {
  const location = databaseLocation();
  if (!location) throw new Error("No database is connected. Set DATABASE_URL and DATABASE_AUTH_TOKEN, then deploy again.");
  const { url, authToken } = location;
  const local = url.startsWith("file:");
  if (local) mkdirSync(path.dirname(path.resolve(url.slice("file:".length))), { recursive: true });

  const client = createClient({ url, authToken, timeout: 5000 });
  if (local) await client.execute("PRAGMA journal_mode = WAL");
  const db = drizzle(client, { schema });

  await prepare(db);
  return db;
}

/**
 * Creates tables and starter content when they are missing. Two servers starting
 * at once can race here; the loser's batch rolls back and it simply looks again.
 */
async function prepare(db: Db): Promise<void> {
  const migrationsFolder = path.join(process.cwd(), "drizzle");
  for (let attempt = 1; ; attempt++) {
    try {
      await migrate(db, { migrationsFolder });
      const [{ count }] = await db.select({ count: sql<number>`count(*)` }).from(schema.settings);
      if (count === 0) await seed(db);
      return;
    } catch (error) {
      if (attempt === 4) throw error;
      await new Promise((resolve) => setTimeout(resolve, 150 * attempt));
    }
  }
}

// Kept on globalThis so hot reloads in development reuse one connection.
const store = globalThis as typeof globalThis & { __portfolioDb?: Promise<Db> };

/** The database, opened and prepared on first use. */
export function getDb(): Promise<Db> {
  store.__portfolioDb ??= open().catch((error) => {
    store.__portfolioDb = undefined;
    throw error;
  });
  return store.__portfolioDb;
}

export { schema };
