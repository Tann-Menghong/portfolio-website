import "server-only";
import { asc, desc, eq, gte, and, lt, ne, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { messages, pages, posts, projects, referrers, views } from "@/db/schema";
import { chosenDate, postDraft, projectDraft } from "@/lib/content/entries";
import { parseSections } from "@/lib/content/sections";
import { getCatalog, getSite } from "./content";

/** Reads for the admin. Unlike the public ones, these include drafts. */

export async function countUnread(): Promise<number> {
  const db = await getDb();
  const [row] = await db.select({ count: sql<number>`count(*)` }).from(messages).where(eq(messages.status, "new"));
  return row.count;
}

const DAY = 86_400_000;
const isoDay = (time: number) => new Date(time).toISOString().slice(0, 10);

export async function getTraffic(days = 30) {
  const db = await getDb();
  const today = Date.now();
  const from = isoDay(today - (days - 1) * DAY);
  const before = isoDay(today - (2 * days - 1) * DAY);
  const total = sql<number>`sum(${views.count})`;
  const [perDay, [previous], topPaths, topHosts, pageRows, projectRows, postRows] = await db.batch([
    db.select({ day: views.day, count: total }).from(views).where(gte(views.day, from)).groupBy(views.day),
    db.select({ count: sql<number>`coalesce(${total}, 0)` }).from(views).where(and(gte(views.day, before), lt(views.day, from))),
    db.select({ path: views.path, count: total }).from(views).where(gte(views.day, from)).groupBy(views.path).orderBy(desc(total)).limit(6),
    db
      .select({ host: referrers.host, count: sql<number>`sum(${referrers.count})` })
      .from(referrers)
      .where(gte(referrers.day, from))
      .groupBy(referrers.host)
      .orderBy(desc(sql`sum(${referrers.count})`))
      .limit(6),
    db.select({ slug: pages.slug, title: pages.title }).from(pages),
    db.select({ slug: projects.slug, title: projects.title }).from(projects),
    db.select({ slug: posts.slug, title: posts.title }).from(posts),
  ]);
  const counts = new Map(perDay.map((row) => [row.day, row.count]));
  const titles = new Map<string, string>([
    ...pageRows.map((row) => [`/${row.slug}`, row.title] as [string, string]),
    ...projectRows.map((row) => [`/projects/${row.slug}`, row.title] as [string, string]),
    ...postRows.map((row) => [`/blog/${row.slug}`, row.title] as [string, string]),
  ]);
  const series = Array.from({ length: days }, (_, i) => {
    const day = isoDay(today - (days - 1 - i) * DAY);
    return { day, count: counts.get(day) ?? 0 };
  });
  return {
    series,
    total: series.reduce((sum, day) => sum + day.count, 0),
    previous: previous.count,
    pages: topPaths.map((row) => ({ ...row, title: titles.get(row.path) ?? row.path })),
    referrers: topHosts,
  };
}

/** What a new site still needs, worked out from what's in it. */
export async function getChecklist() {
  const db = await getDb();
  const [site, [home], [ownProject], samples] = await Promise.all([
    getSite(),
    db.select({ id: pages.id, createdAt: pages.createdAt, updatedAt: pages.updatedAt }).from(pages).where(eq(pages.slug, "")).limit(1),
    db.select({ id: projects.id }).from(projects).where(eq(projects.sample, false)).limit(1),
    countSamples(),
  ]);
  const { identity, seo } = site;
  return {
    samples,
    steps: [
      {
        title: "Fill in your profile",
        text: "Your photo, where you’re based and your social links.",
        href: "/admin/settings/profile",
        done: Boolean(identity.photo || identity.location) && identity.socials.some((link) => link.url),
      },
      {
        title: "Make the home page yours",
        text: "Click any text in the preview to rewrite it.",
        href: home ? `/admin/editor/${home.id}` : "/admin/pages",
        done: Boolean(home && home.updatedAt.getTime() > home.createdAt.getTime()),
      },
      {
        title: "Add your first project",
        text: "A name, a picture and a few sentences are enough to start.",
        href: "/admin/projects?new",
        done: Boolean(ownProject),
      },
      {
        title: "Check your site address",
        text: "Search engines and link previews need to know where the site lives.",
        href: "/admin/settings/sharing",
        done: Boolean(seo.siteUrl),
      },
    ],
  };
}

export async function countSamples(): Promise<{ projects: number; posts: number }> {
  const db = await getDb();
  const [[a], [b]] = await db.batch([
    db.select({ count: sql<number>`count(*)` }).from(projects).where(eq(projects.sample, true)),
    db.select({ count: sql<number>`count(*)` }).from(posts).where(eq(posts.sample, true)),
  ]);
  return { projects: a.count, posts: b.count };
}

export async function getLatestMessages(limit = 4) {
  const db = await getDb();
  return db.select().from(messages).where(ne(messages.status, "archived")).orderBy(desc(messages.createdAt)).limit(limit);
}

export async function listPages() {
  const db = await getDb();
  const { header } = await getSite();
  const menu = new Set(header.links.map((link) => link.href));
  const rows = await db
    .select({
      id: pages.id,
      slug: pages.slug,
      title: pages.title,
      status: pages.status,
      updatedAt: pages.updatedAt,
    })
    .from(pages)
    .orderBy(asc(pages.createdAt));
  // Home always comes first.
  return rows.sort((a, b) => Number(a.slug !== "") - Number(b.slug !== "")).map((page) => ({ ...page, inMenu: menu.has(`/${page.slug}`) }));
}

export async function listProjects() {
  const db = await getDb();
  return db
    .select({
      id: projects.id,
      slug: projects.slug,
      title: projects.title,
      cover: projects.cover,
      tags: projects.tags,
      year: projects.year,
      featured: projects.featured,
      status: projects.status,
      sample: projects.sample,
    })
    .from(projects)
    .orderBy(asc(projects.position), desc(projects.createdAt));
}

export async function listPosts() {
  const db = await getDb();
  const rows = await db
    .select({
      id: posts.id,
      slug: posts.slug,
      title: posts.title,
      tags: posts.tags,
      status: posts.status,
      publishedAt: posts.publishedAt,
      sample: posts.sample,
    })
    .from(posts)
    .orderBy(desc(posts.publishedAt));
  return rows.map(({ status, publishedAt, ...row }) => ({
    ...row,
    at: publishedAt.getTime(),
    state: status === "draft" ? ("draft" as const) : publishedAt.getTime() > Date.now() ? ("scheduled" as const) : ("published" as const),
  }));
}

/** One project as its form edits it. */
export async function getProjectForm(id: string) {
  const readAt = Date.now();
  const db = await getDb();
  const [row] = await db.select().from(projects).where(eq(projects.id, id)).limit(1);
  return row ? { readAt, draft: projectDraft.parse(row) } : null;
}

/** One post as its form edits it. */
export async function getPostForm(id: string) {
  const readAt = Date.now();
  const db = await getDb();
  const [row] = await db.select().from(posts).where(eq(posts.id, id)).limit(1);
  return row ? { readAt, draft: postDraft.parse({ ...row, publishedAt: chosenDate(row) }) } : null;
}

/** Newest first. The inbox shows a few hundred at most, which is plenty for one person's site. */
export async function listMessages(archived: boolean) {
  const db = await getDb();
  const rows = await db
    .select()
    .from(messages)
    .where(archived ? eq(messages.status, "archived") : ne(messages.status, "archived"))
    .orderBy(desc(messages.createdAt))
    .limit(300);
  return rows.map((row) => ({ ...row, createdAt: row.createdAt.getTime() }));
}

/** Everything the page editor needs, or null when there is no such page. */
export async function getEditorData(id: string) {
  // Taken before reading, so a save that lands in between counts as newer.
  const readAt = Date.now();
  const db = await getDb();
  const [[page], site, catalog, all] = await Promise.all([db.select().from(pages).where(eq(pages.id, id)).limit(1), getSite(), getCatalog(), listPages()]);
  if (!page) return null;
  const { title, slug, status, seo } = page;
  return {
    readAt,
    site,
    catalog,
    pages: all.map((other) => ({ id: other.id, title: other.title, status: other.status })),
    doc: {
      page: { title, slug, status, seo, sections: parseSections(page.sections) },
      design: { theme: site.theme, header: site.header, footer: site.footer },
    },
  };
}
