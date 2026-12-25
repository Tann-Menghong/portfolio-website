"use server";

import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { posts, projects, settings } from "@/db/schema";
import { LABELS, SITE_SCHEMAS, type LabelKey, type Site } from "@/lib/content/site";
import { asOwner, Problem, type Result } from "@/server/auth";
import { getSite } from "@/server/content";
import { emailConfigured, notificationAddress, sendTestEmail } from "@/server/email";
import { refreshSite } from "@/server/publish";

type Editable = Pick<Site, "identity" | "labels" | "seo" | "advanced">;

/** Saves the given groups of settings and returns them as stored, tidied up. */
export async function saveSettings(changes: Partial<Editable>): Promise<Result<Partial<Editable>>> {
  return asOwner(async () => {
    const values: Partial<Record<keyof Editable, unknown>> = {};
    if (changes.identity) {
      const identity = SITE_SCHEMAS.identity.parse(changes.identity);
      if (!identity.name.trim()) throw new Problem("Your name can’t be empty. It’s used all over the site.");
      values.identity = { ...identity, name: identity.name.trim().slice(0, 80) };
    }
    if (changes.labels) {
      // Only wording that differs is stored, so later improvements to the defaults still arrive.
      values.labels = Object.fromEntries(
        Object.entries(SITE_SCHEMAS.labels.parse(changes.labels)).filter(([key, value]) => value !== LABELS[key as LabelKey][1]),
      );
    }
    if (changes.seo) {
      const seo = SITE_SCHEMAS.seo.parse(changes.seo);
      values.seo = { ...seo, siteUrl: cleanSiteUrl(seo.siteUrl), language: cleanLanguage(seo.language) };
    }
    if (changes.advanced) values.advanced = SITE_SCHEMAS.advanced.parse(changes.advanced);

    const db = await getDb();
    const now = new Date();
    for (const [key, value] of Object.entries(values)) {
      await db
        .insert(settings)
        .values({ key, value, updatedAt: now })
        .onConflictDoUpdate({ target: settings.key, set: { value, updatedAt: now } });
    }
    refreshSite();
    return Object.fromEntries(
      Object.entries(values).map(([key, value]) => [key, SITE_SCHEMAS[key as keyof Editable].parse(value)]),
    ) as Partial<Editable>;
  });
}

function cleanSiteUrl(input: string): string {
  const text = input.trim();
  if (!text) return "";
  try {
    const url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
    if (!url.hostname.includes(".") && url.hostname !== "localhost") throw new Error();
    return url.origin;
  } catch {
    throw new Problem("The site address should look like https://example.com.");
  }
}

function cleanLanguage(input: string): string {
  try {
    return Intl.getCanonicalLocales(input.trim() || "en")[0];
  } catch {
    throw new Problem("The language should be a short code, like en, fr or km.");
  }
}

export async function testEmail(): Promise<Result<{ to: string }>> {
  return asOwner(async () => {
    if (!emailConfigured()) throw new Problem("Email isn’t set up on the server yet. Add SMTP_URL first.");
    const to = notificationAddress(await getSite());
    if (!to) throw new Problem("Add an address to send messages to, then save.");
    try {
      await sendTestEmail(to);
    } catch (error) {
      console.error("Test email:", error);
      throw new Problem(`The mail server refused it: ${error instanceof Error ? error.message : "unknown error"}`);
    }
    return { to };
  });
}

/** Clears the starter projects and posts that haven't been edited. */
export async function removeSamples(): Promise<Result> {
  return asOwner(async () => {
    const db = await getDb();
    await db.batch([db.delete(projects).where(eq(projects.sample, true)), db.delete(posts).where(eq(posts.sample, true))]);
    refreshSite();
    return null;
  });
}
