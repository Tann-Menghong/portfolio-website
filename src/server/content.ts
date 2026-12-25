import "server-only";
import { cache } from "react";
import { and, asc, desc, eq, lte, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { pages, posts, projects, settings } from "@/db/schema";
import type { Catalog } from "@/lib/content/cards";
import { parseSite, type Site } from "@/lib/content/site";

/** Reads shared by the public site and the admin. `cache` keeps each to one query per request. */

export const getSite = cache(async (): Promise<Site> => {
  const db = await getDb();
  const rows = await db.select({ key: settings.key, value: settings.value }).from(settings);
  return parseSite(Object.fromEntries(rows.map((row) => [row.key, row.value])));
});

const live = () => and(eq(posts.status, "published"), lte(posts.publishedAt, new Date()));

const minutes = sql<number>`max(1, cast(round(length(${posts.body}) / 1300.0) as integer))`;

export const projectCard = {
  id: projects.id,
  slug: projects.slug,
  title: projects.title,
  summary: projects.summary,
  cover: projects.cover,
  tags: projects.tags,
  year: projects.year,
  featured: projects.featured,
  sample: projects.sample,
};

export const getCatalog = cache(async (): Promise<Catalog> => {
  const db = await getDb();
  const [projectRows, postRows] = await db.batch([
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
  ]);
  return { projects: projectRows, posts: postRows.map((post) => ({ ...post, date: post.date.toISOString() })) };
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

export function readingMinutes(html: string): number {
  return Math.max(1, Math.round(html.length / 1300));
}

/**
 * Where "All projects" and "All posts" should lead. Pages can be renamed, moved or
 * deleted, so this looks for whichever page actually shows the list.
 */
export const getListPaths = cache(async (): Promise<{ projects: string | null; posts: string | null }> => {
  const db = await getDb();
  const rows = await db.select({ slug: pages.slug, sections: pages.sections }).from(pages).where(eq(pages.status, "published"));
  const find = (type: "projects" | "posts") => {
    const lists = rows.flatMap(({ slug, sections }) =>
      sections
        .filter((section) => section.type === type && !section.hidden)
        .map(({ props }) => ({
          slug,
          complete: !props.limit && (type === "projects" ? props.source === "all" : !props.tag),
        })),
    );
    const best = lists.find((l) => l.complete) ?? lists.find((l) => l.slug) ?? lists[0];
    return best ? `/${best.slug}` : null;
  };
  return { projects: find("projects"), posts: find("posts") };
});

export function nextProject<T extends { id: string }>(all: T[], id: string): T | null {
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
