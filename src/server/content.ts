import "server-only";
import { cache } from "react";
import { and, asc, desc, eq, lte, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { collections, entries, pages, posts, projects, settings } from "@/db/schema";
import type { Catalog } from "@/lib/content/cards";
import { readValues } from "@/lib/content/collections";
import { parseSite, type Site } from "@/lib/content/site";
import { dayIn } from "@/lib/text";

/** Reads shared by the public site and the admin. `cache` keeps each to one query per request. */

export const getSite = cache(async (): Promise<Site> => {
  const db = await getDb();
  const rows = await db.select({ key: settings.key, value: settings.value }).from(settings);
  return parseSite(Object.fromEntries(rows.map((row) => [row.key, row.value])));
});

const live = () => and(eq(posts.status, "published"), lte(posts.publishedAt, new Date()));

const minutes = sql<number>`max(1, cast(round(length(${posts.body}) / 1300.0) as integer))`;

const projectCard = {
  id: projects.id,
  slug: projects.slug,
  title: projects.title,
  summary: projects.summary,
  cover: projects.cover,
  tags: projects.tags,
  year: projects.year,
  featured: projects.featured,
  sample: projects.sample,
  lock: projects.lock,
};

export const getCatalog = cache(async (): Promise<Catalog> => {
  const db = await getDb();
  const [projectRows, postRows, collectionRows, entryRows] = await db.batch([
    db.select(projectCard).from(projects).where(eq(projects.status, "published")).orderBy(asc(projects.position), desc(projects.createdAt)),
    db
      .select({
        id: posts.id,
        slug: posts.slug,
        title: posts.title,
        excerpt: posts.excerpt,
        cover: posts.cover,
        tags: posts.tags,
        date: posts.publishedAt,
        minutes,
        sample: posts.sample,
      })
      .from(posts)
      .where(live())
      .orderBy(desc(posts.publishedAt)),
    db.select().from(collections).orderBy(asc(collections.position), asc(collections.createdAt)),
    db
      .select({ id: entries.id, collectionId: entries.collectionId, slug: entries.slug, title: entries.title, values: entries.values })
      .from(entries)
      .where(eq(entries.status, "published"))
      .orderBy(asc(entries.position), desc(entries.createdAt)),
  ]);
  return {
    projects: projectRows.map(({ lock, ...project }) => ({ ...project, locked: lock !== "" })),
    posts: postRows.map((post) => ({ ...post, date: post.date.toISOString() })),
    collections: collectionRows.map(({ id, slug, name, singular, pages, fields }) => {
      const short = fields.filter((field) => field.kind !== "rich");
      const own = entryRows.filter((entry) => entry.collectionId === id);
      return { id, slug, name, singular, pages, fields, entries: own.map(({ id, slug, title, values }) => ({ id, slug, title, values: readValues(short, values) })) };
    }),
    today: dayIn((await getSite()).seo.timeZone),
  };
});

export const getPageBySlug = cache(async (slug: string) => {
  const db = await getDb();
  const [page] = await db
    .select()
    .from(pages)
    .where(and(eq(pages.slug, slug), eq(pages.status, "published")))
    .limit(1);
  return page ?? null;
});

/** Addresses of pages only the owner can open for now. */
export const getDraftPaths = cache(async (): Promise<Set<string>> => {
  const db = await getDb();
  const rows = await db.select({ slug: pages.slug }).from(pages).where(eq(pages.status, "draft"));
  return new Set(rows.map(({ slug }) => `/${slug}`));
});

export const getProjectBySlug = cache(async (slug: string) => {
  const db = await getDb();
  const [project] = await db
    .select()
    .from(projects)
    .where(and(eq(projects.slug, slug), eq(projects.status, "published")))
    .limit(1);
  return project ?? null;
});

export const getPostBySlug = cache(async (slug: string) => {
  const db = await getDb();
  const [post] = await db.select().from(posts).where(and(eq(posts.slug, slug), live())).limit(1);
  return post ?? null;
});

/** What lives at /talks/my-talk, if that is an entry of a collection. */
export const getEntryByPath = cache(async (path: string) => {
  const [first, second, ...more] = path.split("/");
  if (!first || !second || more.length) return null;
  const db = await getDb();
  const [found] = await db
    .select({ entry: entries, collection: collections })
    .from(entries)
    .innerJoin(collections, eq(entries.collectionId, collections.id))
    .where(and(eq(collections.slug, first), eq(collections.pages, true), eq(entries.slug, second), eq(entries.status, "published")))
    .limit(1);
  return found ?? null;
});

export function readingMinutes(html: string): number {
  return Math.max(1, Math.round(html.length / 1300));
}

/**
 * Where "All projects", "All posts" and the lists of a collection are. Pages can be renamed,
 * moved or deleted, so this looks for whichever page actually shows the list.
 */
export const getListPaths = cache(async () => {
  const db = await getDb();
  const rows = await db.select({ slug: pages.slug, sections: pages.sections }).from(pages).where(eq(pages.status, "published"));
  const shown = rows.flatMap(({ slug, sections }) => sections.filter((section) => !section.hidden).map(({ type, props }) => ({ slug, type, props })));
  type Props = Record<string, unknown>;
  const find = (type: string, complete: (props: Props) => boolean, own: (props: Props) => boolean = () => true) => {
    const lists = shown.filter((section) => section.type === type && own(section.props));
    const best = lists.find(({ props }) => !props.limit && complete(props)) ?? lists.find(({ slug }) => slug) ?? lists[0];
    return { path: best ? `/${best.slug}` : null, order: String(best?.props.order ?? ""), only: String(best?.props.only ?? "") };
  };
  return {
    projects: find("projects", ({ source }) => source === "all").path,
    posts: find("posts", ({ tag }) => !tag).path,
    collection: (id: string) => find("collection", ({ only }) => !only, ({ collection }) => collection === id),
  };
});

/** The one after this in the list, starting over at the end. */
export function nextOf<T extends { id: string }>(all: T[], id: string): T | null {
  if (all.length < 2) return null;
  return all[(all.findIndex((p) => p.id === id) + 1) % all.length];
}

/** Two more posts, preferring ones that share a tag. */
export function morePosts<T extends { id: string; tags: string[] }>(all: T[], current: { id: string; tags: string[] }): T[] {
  const shared = (post: T) => post.tags.filter((tag) => current.tags.includes(tag)).length;
  return all
    .filter((post) => post.id !== current.id)
    .sort((a, b) => shared(b) - shared(a))
    .slice(0, 2);
}
