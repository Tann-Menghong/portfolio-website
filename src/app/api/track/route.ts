import { and, eq, lte, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { pages, posts, projects, referrers, views } from "@/db/schema";
import { slugFrom } from "@/lib/text";
import { HINT_COOKIE } from "@/server/auth";
import { getEntryByPath, getSite } from "@/server/content";

export const dynamic = "force-dynamic";

const BOT = /bot|crawl|spider|slurp|preview|headless|lighthouse|monitor|curl|wget|python|axios|node-fetch/i;
/** Enough for any real day, and a ceiling on what a prankster can add. */
const HOSTS_PER_DAY = 200;

/** Counts a page view: a path and a day, plus the site someone came from. Nothing about the person. */
export async function POST(request: Request) {
  const done = new Response(null, { status: 204 });
  const from = request.headers.get("sec-fetch-site");
  if (from && from !== "same-origin") return done;
  if (BOT.test(request.headers.get("user-agent") ?? "bot")) return done;
  if (request.headers.get("cookie")?.includes(`${HINT_COOKIE}=1`)) return done;

  const body = (await request.json().catch(() => null)) as { path?: unknown; from?: unknown } | null;
  if (typeof body?.path !== "string" || body.path.length > 300) return done;
  const path = await knownPath(slugFrom(body.path));
  if (path === null || !(await getSite()).advanced.trackViews) return done;

  const db = await getDb();
  const day = new Date().toISOString().slice(0, 10);
  await db
    .insert(views)
    .values({ day, path, count: 1 })
    .onConflictDoUpdate({ target: [views.day, views.path], set: { count: sql`${views.count} + 1` } });

  const host = referrerHost(body.from, request.headers.get("host"));
  if (host) {
    const [{ hosts }] = await db.select({ hosts: sql<number>`count(*)` }).from(referrers).where(eq(referrers.day, day));
    if (hosts < HOSTS_PER_DAY) {
      await db
        .insert(referrers)
        .values({ day, host, count: 1 })
        .onConflictDoUpdate({ target: [referrers.day, referrers.host], set: { count: sql`${referrers.count} + 1` } });
    }
  }
  return done;
}

/** Only pages that exist are counted, so made-up addresses can't fill the database. */
async function knownPath(path: string): Promise<string | null> {
  const clean = `/${path.replace(/^\/+|\/+$/g, "")}`;
  const entry = /^\/(projects|blog)\/([^/]+)$/.exec(clean);
  const db = await getDb();
  const [row] =
    entry?.[1] === "projects"
      ? await db.select({ id: projects.id }).from(projects).where(and(eq(projects.slug, entry[2]), eq(projects.status, "published")))
      : entry
        ? await db
            .select({ id: posts.id })
            .from(posts)
            .where(and(eq(posts.slug, entry[2]), eq(posts.status, "published"), lte(posts.publishedAt, new Date())))
        : await db.select({ id: pages.id }).from(pages).where(and(eq(pages.slug, clean.slice(1)), eq(pages.status, "published")));
  return row || (await getEntryByPath(clean.slice(1))) ? clean : null;
}

function referrerHost(from: unknown, own: string | null): string | null {
  if (typeof from !== "string" || !from || from.length > 2000) return null;
  try {
    const url = new URL(from);
    if (!/^https?:$/.test(url.protocol) || url.host === own) return null;
    return url.hostname.replace(/^www\./, "").slice(0, 100);
  } catch {
    return null;
  }
}
