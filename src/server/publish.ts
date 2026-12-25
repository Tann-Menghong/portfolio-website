import "server-only";
import { revalidatePath } from "next/cache";
import { eq, ne, and, sql, type SQL } from "drizzle-orm";
import { getDb } from "@/db";
import { pages, posts, projects, settings } from "@/db/schema";
import { Problem } from "./auth";

/** Call after anything a visitor can see has changed. Pages are rebuilt on their next visit. */
export function refreshSite(): void {
  revalidatePath("/", "layout");
}

/** For changes only the owner sees, like reading a message. */
export function refreshAdmin(): void {
  revalidatePath("/(admin)/admin", "layout");
}

// ── Addresses ───────────────────────────────────────────────────────────────

/** First parts of an address that belong to the site itself. */
const RESERVED = new Set(["admin", "api", "media", "brand", "fonts", "_next", "feed.xml", "sitemap.xml", "robots.txt"]);

type Table = typeof pages | typeof projects | typeof posts;

async function isTaken(table: Table, slug: string, ownId: string | null): Promise<boolean> {
  const db = await getDb();
  const same: SQL = eq(table.slug, slug);
  const [row] = await db
    .select({ id: table.id })
    .from(table)
    .where(ownId ? and(same, ne(table.id, ownId)) : same)
    .limit(1);
  return Boolean(row);
}

/** The first free address among `wanted`, `wanted-2`, `wanted-3` and so on. */
export async function freeSlug(table: Table, wanted: string, ownId: string | null = null): Promise<string> {
  const base = wanted || "untitled";
  for (let n = 1; ; n++) {
    const slug = n === 1 ? base : `${base}-${n}`;
    if (!RESERVED.has(slug.split("/")[0]) && !(await isTaken(table, slug, ownId))) return slug;
  }
}

/** For an address someone typed on purpose: accept it or say what is wrong with it. */
export async function claimSlug(table: Table, slug: string, ownId: string | null): Promise<string> {
  if (!slug) throw new Problem("Add an address, using letters or numbers.");
  const first = slug.split("/")[0];
  if (table === pages) {
    if (RESERVED.has(first)) throw new Problem(`Addresses starting with “${first}” are used by the site itself. Choose another.`);
    if (/^(projects|blog)\/[^/]+$/.test(slug)) {
      throw new Problem(`Addresses under /${first}/ belong to your ${first === "blog" ? "posts" : "projects"}. Choose another.`);
    }
  }
  if (await isTaken(table, slug, ownId)) throw new Problem(`“${slug}” is already in use. Choose another address.`);
  return slug;
}

// ── Old addresses ───────────────────────────────────────────────────────────

const REDIRECTS = "redirects";

async function readRedirects(): Promise<Record<string, string>> {
  const db = await getDb();
  const [row] = await db.select({ value: settings.value }).from(settings).where(eq(settings.key, REDIRECTS));
  return (row?.value ?? {}) as Record<string, string>;
}

/** Where a page that has since moved can be found now. */
export async function movedTo(path: string): Promise<string | null> {
  return (await readRedirects())[path] ?? null;
}

/** Remembers a renamed address, so links already out in the world keep working. */
export async function keepOldAddress(from: string, to: string): Promise<void> {
  if (from === to) return;
  const redirects = await readRedirects();
  for (const [old, target] of Object.entries(redirects)) if (target === from) redirects[old] = to;
  redirects[from] = to;
  delete redirects[to];
  await writeRedirects(redirects);
}

/** A new page at an address wins over an old redirect from it. */
export async function reclaimAddress(path: string): Promise<void> {
  const redirects = await readRedirects();
  if (!(path in redirects)) return;
  delete redirects[path];
  await writeRedirects(redirects);
}

/**
 * While a page is the home page, its own address leads to `/`. That is also how
 * it gets the same address back when another page takes over.
 */
export async function addressBeforeHome(): Promise<string | null> {
  const old = Object.entries(await readRedirects()).findLast(([, target]) => target === "/");
  return old ? old[0].slice(1) : null;
}

/** After the home page moved to `outgoing`, making room for the page that lived at `incoming`. */
export async function swapHomeAddresses(outgoing: string, incoming: string): Promise<void> {
  const redirects = await readRedirects();
  for (const [old, target] of Object.entries(redirects)) {
    if (target === "/") redirects[old] = `/${outgoing}`;
    else if (target === `/${incoming}`) redirects[old] = "/";
  }
  delete redirects[`/${outgoing}`];
  delete redirects[`/${incoming}`];
  redirects[`/${incoming}`] = "/";
  await writeRedirects(redirects);
}

async function writeRedirects(redirects: Record<string, string>): Promise<void> {
  const db = await getDb();
  const row = { key: REDIRECTS, value: redirects, updatedAt: new Date() };
  await db
    .insert(settings)
    .values(row)
    .onConflictDoUpdate({ target: settings.key, set: { value: sql`excluded.value`, updatedAt: row.updatedAt } });
}
