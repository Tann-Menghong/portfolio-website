import "server-only";
import { createHmac } from "node:crypto";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { settings } from "@/db/schema";
import { parseLocks, type Lock } from "@/lib/locks";
import { KNOWN_COOKIE } from "@/site/remember";
import { getOwner, isEncrypted, sameSecret } from "./auth";

/*
 * Pages and projects can ask for a password. The page everyone gets holds nothing but its
 * name and a box to type in: what it hides is sent by an action, once the password is right.
 * A page whose password is missing altogether stays shut for everyone but the owner.
 */

export const LOCKS_KEY = "locks";
const DAYS = 30;

export const getLocks = cache(async (): Promise<Lock[]> => {
  const db = await getDb();
  const [row] = await db.select({ value: settings.value }).from(settings).where(eq(settings.key, LOCKS_KEY));
  return parseLocks(row?.value);
});

export async function writeLocks(locks: Lock[]): Promise<void> {
  const db = await getDb();
  await db
    .insert(settings)
    .values({ key: LOCKS_KEY, value: locks, updatedAt: new Date() })
    .onConflictDoUpdate({ target: settings.key, set: { value: sql`excluded.value`, updatedAt: new Date() } });
}

const cookieName = ({ id }: { id: string }) => `portfolio_key_${id}`;
/** Signed with the stored password, so changing that shuts out everyone who only knows the old one. */
const signature = ({ id, hash }: Lock) => createHmac("sha256", hash).update(`unlock:${id}`).digest("base64url");

/** Whether whoever sent this request may see what is behind a lock. */
export async function mayOpen(lockId: string): Promise<boolean> {
  const lock = (await getLocks()).find(({ id }) => id === lockId);
  const given = lock && (await cookies()).get(cookieName(lock))?.value;
  return Boolean(given && sameSecret(given, signature(lock))) || Boolean(await getOwner());
}

/** Lets this visitor in for a month, on every page that asks for the same password. */
export async function letIn(lock: Lock): Promise<void> {
  const [jar, list] = [await cookies(), await headers()];
  const shared = { secure: isEncrypted(list), sameSite: "lax", path: "/", maxAge: DAYS * 86_400 } as const;
  jar.set(cookieName(lock), signature(lock), { ...shared, httpOnly: true });
  jar.set(KNOWN_COOKIE, "1", shared);
}
