import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { lt, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { attempts } from "@/db/schema";

const MINUTE = 60_000;
export const LIMITS = {
  loginAddress: { max: 10, window: 15 * MINUTE },
  // High enough that a stranger can't easily lock the owner out by guessing.
  loginAccount: { max: 50, window: 15 * MINUTE },
  setup: { max: 10, window: 15 * MINUTE },
  unlockAddress: { max: 10, window: 15 * MINUTE },
  // For one password from anywhere, so guessing it from many addresses gets nowhere either.
  unlockAny: { max: 150, window: 15 * MINUTE },
  contact: { max: 5, window: 60 * MINUTE },
  // Guests answering an invitation often share one connection.
  form: { max: 12, window: 60 * MINUTE },
} as const;

/** Counts one attempt. Returns false once the limit for this window is used up. */
export async function allow(kind: keyof typeof LIMITS, subject: string): Promise<boolean> {
  const { max, window } = LIMITS[kind];
  const db = await getDb();
  const now = Date.now();
  const resetAt = new Date(now + window);
  const [row] = await db
    .insert(attempts)
    .values({ key: `${kind}:${fingerprint(subject)}`, count: 1, resetAt })
    .onConflictDoUpdate({
      target: attempts.key,
      set: {
        count: sql`case when ${attempts.resetAt} < ${now} then 1 else ${attempts.count} + 1 end`,
        resetAt: sql`case when ${attempts.resetAt} < ${now} then ${resetAt.getTime()} else ${attempts.resetAt} end`,
      },
    })
    .returning({ count: attempts.count });
  if (Math.random() < 0.02) await db.delete(attempts).where(lt(attempts.resetAt, new Date(now)));
  return row.count <= max;
}

export async function forgive(kind: keyof typeof LIMITS, subject: string): Promise<void> {
  const db = await getDb();
  await db.delete(attempts).where(sql`${attempts.key} = ${`${kind}:${fingerprint(subject)}`}`);
}

/** Addresses are only ever stored as a hash. */
const fingerprint = (value: string) => createHash("sha256").update(value).digest("base64url").slice(0, 22);

export async function clientAddress(): Promise<string> {
  const list = await headers();
  return list.get("x-forwarded-for")?.split(",")[0].trim() || list.get("x-real-ip") || "unknown";
}
