import "server-only";
import { asc, desc } from "drizzle-orm";
import type { Library } from "@/admin/library";
import { getDb } from "@/db";
import { pages, posts, projects } from "@/db/schema";
import { countTags, postHref, projectHref } from "@/lib/content/cards";
import { parseSections, sectionTitle } from "@/lib/content/sections";
import { RESUME_PATH } from "@/lib/content/site";
import { truncate } from "@/lib/text";
import { getSite } from "./content";

/** Everything on the site that a form can link to or choose from, drafts included. */
export async function getLibrary(): Promise<Library> {
  const db = await getDb();
  const { identity } = await getSite();
  const [pageRows, projectRows, postRows] = await db.batch([
    db.select({ slug: pages.slug, title: pages.title, sections: pages.sections }).from(pages).orderBy(asc(pages.createdAt)),
    db
      .select({
        id: projects.id,
        slug: projects.slug,
        title: projects.title,
        cover: projects.cover,
        tags: projects.tags,
        tools: projects.tools,
        status: projects.status,
      })
      .from(projects)
      .orderBy(asc(projects.position), desc(projects.createdAt)),
    db.select({ slug: posts.slug, title: posts.title, tags: posts.tags }).from(posts).orderBy(desc(posts.publishedAt)),
  ]);
  const names = (items: { tags: string[] }[]) => countTags(items).map(({ tag }) => tag);
  return {
    links: [
      ...pageRows.flatMap(({ slug, title, sections }) => [
        { group: "Pages" as const, label: title, href: `/${slug}` },
        ...parseSections(sections)
          .filter((section) => section.style.anchor)
          .map((section) => ({
            group: "Pages" as const,
            label: `${title}, ${truncate(sectionTitle(section), 40)}`,
            href: `/${slug}#${section.style.anchor}`,
          })),
      ]),
      ...(identity.resume ? [{ group: "Pages" as const, label: "Résumé", href: RESUME_PATH }] : []),
      ...projectRows.map(({ slug, title }) => ({ group: "Projects" as const, label: title, href: projectHref(slug) })),
      ...postRows.map(({ slug, title }) => ({ group: "Posts" as const, label: title, href: postHref(slug) })),
    ],
    projects: projectRows.map(({ id, title, cover, status }) => ({ id, title, cover, status })),
    projectTags: names(projectRows),
    postTags: names(postRows),
    tools: names(projectRows.map(({ tools }) => ({ tags: tools }))),
  };
}
