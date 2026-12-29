import "server-only";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect, unstable_rethrow } from "next/navigation";
import { and, eq, gt, lt, ne, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { sessions, settings, users } from "@/db/schema";

const SESSION_COOKIE = "portfolio_session";
/** Readable by the public site's script so it can show an "Edit" button. Grants nothing. */
export const HINT_COOKIE = "portfolio_owner";
const SESSION_DAYS = 30;

export type Owner = { id: string; email: string; sessionId: string };

const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");

export const hasOwner = cache(async (): Promise<boolean> => {
  const db = await getDb();
  const [row] = await db.select({ id: users.id }).from(users).limit(1);
  return Boolean(row);
});

/** The signed-in owner for this request, or null. */
export const getOwner = cache(async (): Promise<Owner | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const db = await getDb();
  const [row] = await db
    .select({ id: users.id, email: users.email, sessionId: sessions.id })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.id, sha256(token)), gt(sessions.expiresAt, new Date())))
    .limit(1);
  return row ?? null;
});

/** For admin pages. Every page calls this itself; layouts alone are not a security boundary. */
export async function requireOwner(): Promise<Owner> {
  const owner = await getOwner();
  if (owner) return owner;
  redirect((await hasOwner()) ? "/admin/login" : "/admin/setup");
}

/** Decided per request, so signing in also works on plain http while testing on a local network. */
export const isEncrypted = (list: Headers) => list.get("x-forwarded-proto")?.split(",")[0].trim() === "https";

export async function startSession(userId: string): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const [jar, list, db] = [await cookies(), await headers(), await getDb()];
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_DAYS * 86_400_000);
  await db.batch([
    db.delete(sessions).where(lt(sessions.expiresAt, now)),
    db.insert(sessions).values({
      id: sha256(token),
      userId,
      userAgent: (list.get("user-agent") ?? "").slice(0, 300),
      expiresAt,
      createdAt: now,
    }),
  ]);
  const shared = { secure: isEncrypted(list), sameSite: "lax", path: "/", expires: expiresAt } as const;
  jar.set(SESSION_COOKIE, token, { ...shared, httpOnly: true });
  jar.set(HINT_COOKIE, "1", shared);
}

export async function endSession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await (await getDb()).delete(sessions).where(eq(sessions.id, sha256(token)));
  jar.delete(SESSION_COOKIE);
  jar.delete(HINT_COOKIE);
}

export async function endOtherSessions(owner: Owner): Promise<void> {
  const db = await getDb();
  await db.delete(sessions).where(and(eq(sessions.userId, owner.id), ne(sessions.id, owner.sessionId)));
}

export async function countOtherSessions(owner: Owner): Promise<number> {
  const db = await getDb();
  const [row] = await db
    .select({ count: sql<number>`count(*)` })
    .from(sessions)
    .where(and(eq(sessions.userId, owner.id), ne(sessions.id, owner.sessionId), gt(sessions.expiresAt, new Date())));
  return row.count;
}

// ── First-run setup ─────────────────────────────────────────────────────────

const SETUP_KEY = "setup-code";
let announced = false;

/**
 * Until the first account exists, anyone who finds the site could create it. In
 * production that takes a code only the person running the server can see.
 */
export async function setupCode(): Promise<string | null> {
  if (process.env.NODE_ENV !== "production") return null;
  if (process.env.SETUP_CODE) return process.env.SETUP_CODE;
  const db = await getDb();
  const code = randomBytes(5).toString("hex").toUpperCase().replace(/(.{5})/, "$1-");
  await db.insert(settings).values({ key: SETUP_KEY, value: code, updatedAt: new Date() }).onConflictDoNothing();
  const [row] = await db.select({ value: settings.value }).from(settings).where(eq(settings.key, SETUP_KEY));
  if (!announced) {
    announced = true;
    console.log(`\n  Setup code for your portfolio: ${row.value}\n  Enter it at /admin/setup to create your account.\n`);
  }
  return String(row.value);
}

export function sameSecret(a: string, b: string): boolean {
  return timingSafeEqual(Buffer.from(sha256(a.trim())), Buffer.from(sha256(b.trim())));
}

export async function clearSetupCode(): Promise<void> {
  await (await getDb()).delete(settings).where(eq(settings.key, SETUP_KEY));
}

// ── Actions ─────────────────────────────────────────────────────────────────

export type Result<T = null> = { ok: true; data: T } | { ok: false; error: string; code?: "conflict" };

/** An error whose message is written for the person using the admin. */
export class Problem extends Error {
  constructor(
    message: string,
    readonly code?: "conflict",
  ) {
    super(message);
  }
}

/** Every admin action runs through here: sign-in is checked first, and failures become plain messages. */
export async function asOwner<T>(work: (owner: Owner) => Promise<T>): Promise<Result<T>> {
  try {
    const owner = await getOwner();
    if (!owner) return { ok: false, error: "You’ve been signed out. Sign in again in another tab, then come back and retry." };
    return { ok: true, data: await work(owner) };
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof Problem) return { ok: false, error: error.message, code: error.code };
    console.error(error);
    return { ok: false, error: "Something went wrong, so nothing was saved. Please try again." };
  }
}
