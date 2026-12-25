import "server-only";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { createClient } from "@libsql/client";
import { sql } from "drizzle-orm";
import { drizzle, type LibSQLDatabase } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import * as schema from "./schema";
import { seed } from "./seed";

export type Db = LibSQLDatabase<typeof schema>;

const DEFAULT_URL = "file:./data/portfolio.db";

function databaseUrl(): string {
  const url = process.env.DATABASE_URL?.trim();
  if (url) return url;
  if (process.env.VERCEL || process.env.NETLIFY) {
    throw new Error(
      "DATABASE_URL is not set. This host has no permanent disk, so the site needs a hosted database. " +
        "Create a free one at https://turso.tech and set DATABASE_URL and DATABASE_AUTH_TOKEN.",
    );
  }
  return DEFAULT_URL;
}

async function open(): Promise<Db> {
  const url = databaseUrl();
  const local = url.startsWith("file:");
  if (local) mkdirSync(path.dirname(path.resolve(url.slice("file:".length))), { recursive: true });

  const client = createClient({ url, authToken: process.env.DATABASE_AUTH_TOKEN, timeout: 5000 });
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
