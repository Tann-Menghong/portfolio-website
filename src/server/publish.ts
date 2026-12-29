import "server-only";
import { revalidatePath } from "next/cache";
import { and, eq, ne, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { collections, entries, pages, posts, projects, settings } from "@/db/schema";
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
/** First parts whose second part is something the site keeps. */
const LISTS: Record<string, string> = { projects: "projects", blog: "posts" };

/** Where an address has to be unique: among all pages, for instance, or among the entries of one collection. */
type Place = typeof pages | typeof projects | typeof posts | typeof collections | { entriesOf: { id: string; slug: string } };

async function isTaken(place: Place, slug: string, ownId: string | null): Promise<boolean> {
  const db = await getDb();
  const mine = (table: { id: typeof pages.id | typeof entries.id }) => (ownId ? ne(table.id, ownId) : undefined);
  if ("entriesOf" in place) {
    const { id, slug: first } = place.entriesOf;
    const [found, page] = await db.batch([
      db.select({ id: entries.id }).from(entries).where(and(eq(entries.collectionId, id), eq(entries.slug, slug), mine(entries))).limit(1),
      // A page that was there before the collection keeps its address.
      db.select({ id: pages.id }).from(pages).where(eq(pages.slug, `${first}/${slug}`)).limit(1),
    ]);
    return found.length + page.length > 0;
  }
  const table = place as typeof pages;
  const found = await db.select({ id: table.id }).from(table).where(and(eq(table.slug, slug), mine(table))).limit(1);
  return found.length > 0;
}

/** Why an address can't be given out here, or null when it can. */
async function refusal(place: Place, slug: string): Promise<string | null> {
  const [first, second, ...more] = slug.split("/");
  if ((place === pages || place === collections) && RESERVED.has(first)) return `Addresses starting with “${first}” are used by the site itself. Choose another.`;
  const list = Object.hasOwn(LISTS, first) ? LISTS[first] : null;
  if (place === collections && list) return `Addresses under /${first}/ already belong to your ${list}. Choose another.`;
  if (place === pages && second && !more.length) {
    if (list) return `Addresses under /${first}/ belong to your ${list}. Choose another.`;
    const db = await getDb();
    const [collection] = await db.select({ name: collections.name }).from(collections).where(eq(collections.slug, first)).limit(1);
    if (collection) return `Addresses under /${first}/ belong to “${collection.name}”. Choose another.`;
  }
  return null;
}

/** The first free address among `wanted`, `wanted-2`, `wanted-3` and so on. */
export async function freeSlug(place: Place, wanted: string, ownId: string | null = null): Promise<string> {
  let base = wanted || "untitled";
  // Below an address that belongs to something else, no number would help.
  if (base.includes("/") && (await refusal(place, base))) base = base.replaceAll("/", "-");
  for (let n = 1; ; n++) {
    const slug = n === 1 ? base : `${base}-${n}`;
    if (!(await refusal(place, slug)) && !(await isTaken(place, slug, ownId))) return slug;
  }
}

/** For an address someone typed on purpose: accept it or say what is wrong with it. */
export async function claimSlug(place: Place, slug: string, ownId: string | null): Promise<string> {
  if (!slug) throw new Problem("Add an address, using letters or numbers.");
  const problem = await refusal(place, slug);
  if (problem) throw new Problem(problem);
  if (await isTaken(place, slug, ownId)) throw new Problem(`“${slug}” is already in use. Choose another address.`);
  return slug;
}

// ── Old addresses ───────────────────────────────────────────────────────────

const REDIRECTS = "redirects";

async function readRedirects(): Promise<Record<string, string>> {
  const db = await getDb();
  const [row] = await db.select({ value: settings.value }).from(settings).where(eq(settings.key, REDIRECTS));
  return (row?.value ?? {}) as Record<string, string>;
}

/** Everything below an address, for a collection that moved with all its entries. */
export const below = (slug: string) => `/${slug}/*`;

/** Where a page that has since moved can be found now. */
export async function movedTo(path: string): Promise<string | null> {
  const redirects = await readRedirects();
  if (redirects[path]) return redirects[path];
  const [, first, second, ...more] = path.split("/");
  const moved = second && !more.length ? redirects[below(first)] : undefined;
  return moved ? moved.replace("*", () => second) : null;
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
