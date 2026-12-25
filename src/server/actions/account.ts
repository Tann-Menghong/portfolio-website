"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { settings, users } from "@/db/schema";
import { newId } from "@/lib/id";
import { isTimeZone } from "@/lib/text";
import { findPreset } from "@/lib/theme/presets";
import {
  asOwner,
  clearSetupCode,
  endOtherSessions,
  endSession,
  hasOwner,
  Problem,
  sameSecret,
  setupCode,
  startSession,
  type Result,
} from "@/server/auth";
import { getSite } from "@/server/content";
import { allow, clientAddress, forgive } from "@/server/limits";
import { hashPassword, verifyPassword } from "@/server/passwords";
import { refreshAdmin, refreshSite } from "@/server/publish";

const NAME = z.string().trim().min(1, "Enter your name.").max(80, "Keep your name under 80 characters.");
const EMAIL = z.string().trim().toLowerCase().max(200).pipe(z.email("Enter a full email address, like name@example.com."));
const PASSWORD = z
  .string()
  .min(10, "Use at least 10 characters. A short sentence works well.")
  .max(200, "Use 200 characters or fewer.");

export type SetupState = {
  field?: "name" | "email" | "password" | "code";
  error?: string;
  values?: { name: string; role: string; email: string; preset: string };
};

/** Creates the one account this site has, and signs it in. */
export async function createOwner(_: SetupState, form: FormData): Promise<SetupState> {
  if (await hasOwner()) redirect("/admin/login");

  const read = (key: string) => String(form.get(key) ?? "");
  const values = { name: read("name"), role: read("role").trim().slice(0, 120), email: read("email"), preset: read("preset") };
  if (!(await allow("setup", await clientAddress()))) {
    return { error: "Too many attempts. Wait 15 minutes, then try again.", values };
  }

  const checks = { name: NAME.safeParse(values.name), email: EMAIL.safeParse(values.email), password: PASSWORD.safeParse(read("password")) };
  for (const [field, check] of Object.entries(checks)) {
    if (!check.success) return { field: field as SetupState["field"], error: check.error.issues[0].message, values };
  }
  const code = await setupCode();
  if (code && !sameSecret(read("code"), code)) {
    return { field: "code", error: "That isn’t the code from your server. Check the log and try again.", values };
  }

  const name = checks.name.data!;
  const email = checks.email.data!;
  const id = newId();
  const now = new Date();
  const passwordHash = await hashPassword(checks.password.data!);
  const db = await getDb();
  // One statement, so two people submitting at the same moment can't both succeed.
  const created = await db.run(
    sql`insert into ${users} ("id", "email", "password_hash", "created_at", "updated_at")
        select ${id}, ${email}, ${passwordHash}, ${now.getTime()}, ${now.getTime()}
        where not exists (select 1 from ${users})`,
  );
  if (!created.rowsAffected) redirect("/admin/login");

  const site = await getSite();
  const preset = findPreset(values.preset);
  const changes = {
    identity: { ...site.identity, name, role: values.role },
    advanced: { ...site.advanced, notifyEmail: email },
    seo: { ...site.seo, siteUrl: site.seo.siteUrl || (await publicOrigin()), timeZone: isTimeZone(read("timeZone")) ? read("timeZone") : "" },
    ...(preset ? { theme: preset.theme } : {}),
  };
  for (const [key, value] of Object.entries(changes)) {
    await db
      .insert(settings)
      .values({ key, value, updatedAt: now })
      .onConflictDoUpdate({ target: settings.key, set: { value, updatedAt: now } });
  }
  await clearSetupCode();
  await startSession(id);
  refreshSite();
  redirect("/admin");
}

/** The address this request came in on, unless it's only reachable from this computer. */
async function publicOrigin(): Promise<string> {
  const list = await headers();
  const host = list.get("x-forwarded-host") ?? list.get("host") ?? "";
  if (!host || /^(localhost|127\.|0\.0\.0\.0|\[::1?\]|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host)) return "";
  const protocol = list.get("x-forwarded-proto")?.split(",")[0].trim() ?? "https";
  return `${protocol}://${host}`;
}

export type SignInState = { error?: string; email?: string };

/** Takes as long as a real check, so timing doesn't reveal which addresses have an account. */
const NOBODY = `scrypt$32768$8$1$${"A".repeat(22)}$${"A".repeat(43)}`;

export async function signIn(_: SignInState, form: FormData): Promise<SignInState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase().slice(0, 200);
  const password = String(form.get("password") ?? "").slice(0, 200);
  const address = await clientAddress();
  if (!(await allow("loginAddress", address)) || !(await allow("loginAccount", email))) {
    return { error: "Too many attempts. Wait 15 minutes, then try again.", email };
  }
  const db = await getDb();
  const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  const correct = await verifyPassword(password, user?.passwordHash ?? NOBODY);
  if (!user || !correct) return { error: "That email and password don’t match.", email };

  await forgive("loginAddress", address);
  await forgive("loginAccount", email);
  await startSession(user.id);
  const next = String(form.get("next") ?? "");
  redirect(/^\/admin(\/[\w/-]*)?(\?[\w=&-]*)?$/.test(next) ? next : "/admin");
}

export async function signOut(): Promise<void> {
  await endSession();
  redirect("/admin/login");
}

/** The address used to sign in. It appears nowhere on the site. */
export async function changeEmail(input: { email: string; password: string }): Promise<Result> {
  return asOwner(async (owner) => {
    const email = EMAIL.safeParse(input.email);
    if (!email.success) throw new Problem(email.error.issues[0].message);
    await confirmPassword(owner.id, input.password);
    const db = await getDb();
    await db.update(users).set({ email: email.data, updatedAt: new Date() }).where(eq(users.id, owner.id));
    refreshAdmin();
    return null;
  });
}

/** Changing the password signs out every other device. */
export async function changePassword(input: { current: string; next: string }): Promise<Result> {
  return asOwner(async (owner) => {
    const next = PASSWORD.safeParse(input.next);
    if (!next.success) throw new Problem(next.error.issues[0].message);
    await confirmPassword(owner.id, input.current);
    const db = await getDb();
    await db
      .update(users)
      .set({ passwordHash: await hashPassword(next.data), updatedAt: new Date() })
      .where(eq(users.id, owner.id));
    await endOtherSessions(owner);
    refreshAdmin();
    return null;
  });
}

export async function signOutOthers(): Promise<Result> {
  return asOwner(async (owner) => {
    await endOtherSessions(owner);
    refreshAdmin();
    return null;
  });
}

async function confirmPassword(userId: string, password: string): Promise<void> {
  if (!(await allow("loginAccount", `confirm:${userId}`))) throw new Problem("Too many attempts. Wait 15 minutes, then try again.");
  const db = await getDb();
  const [user] = await db.select({ hash: users.passwordHash }).from(users).where(eq(users.id, userId));
  if (!user || !(await verifyPassword(password.slice(0, 200), user.hash))) throw new Problem("Your current password isn’t right.");
  await forgive("loginAccount", `confirm:${userId}`);
}
