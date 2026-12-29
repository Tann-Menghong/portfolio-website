import type { MetadataRoute } from "next";
import { and, eq, lte } from "drizzle-orm";
import { getDb } from "@/db";
import { collections, entries, pages, posts, projects } from "@/db/schema";
import { postHref, projectHref } from "@/lib/content/cards";
import { entryHref } from "@/lib/content/collections";
import { getSite } from "@/server/content";
import { siteUrl } from "@/server/metadata";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = await getSite();
  if (!site.seo.indexable) return [];
  const db = await getDb();
  const [pageRows, projectRows, postRows, entryRows] = await db.batch([
    db.select({ slug: pages.slug, seo: pages.seo, updatedAt: pages.updatedAt }).from(pages).where(and(eq(pages.status, "published"), eq(pages.lock, ""))),
    db.select({ slug: projects.slug, seo: projects.seo, updatedAt: projects.updatedAt }).from(projects).where(and(eq(projects.status, "published"), eq(projects.lock, ""))),
    db
      .select({ slug: posts.slug, seo: posts.seo, updatedAt: posts.updatedAt })
      .from(posts)
      .where(and(eq(posts.status, "published"), lte(posts.publishedAt, new Date()))),
    db
      .select({ slug: entries.slug, seo: entries.seo, updatedAt: entries.updatedAt, collection: { slug: collections.slug } })
      .from(entries)
      .innerJoin(collections, eq(entries.collectionId, collections.id))
      .where(and(eq(entries.status, "published"), eq(collections.pages, true))),
  ]);
  const base = siteUrl(site);
  const entry = (path: string, row: { seo: { hidden: boolean }; updatedAt: Date }) =>
    row.seo.hidden ? [] : [{ url: encodeURI(`${base}${path}`), lastModified: row.updatedAt }];
  return [
    ...pageRows.flatMap((row) => entry(row.slug ? `/${row.slug}` : "/", row)),
    ...projectRows.flatMap((row) => entry(projectHref(row.slug), row)),
    ...postRows.flatMap((row) => entry(postHref(row.slug), row)),
    ...entryRows.flatMap((row) => entry(entryHref(row.collection, row), row)),
  ];
}
