import "server-only";
import { asc, desc } from "drizzle-orm";
import type { Library } from "@/admin/library";
import { getDb } from "@/db";
import { collections, entries, pages, posts, projects } from "@/db/schema";
import { countTags, postHref, projectHref } from "@/lib/content/cards";
import { entryHref, readValue } from "@/lib/content/collections";
import { parseSections, sectionTitle } from "@/lib/content/sections";
import { RESUME_PATH } from "@/lib/content/site";
import { truncate } from "@/lib/text";
import { getSite } from "./content";
import { getLocks } from "./locks";

/** Everything on the site that a form can link to or choose from, drafts included. */
export async function getLibrary(): Promise<Library> {
  const db = await getDb();
  const [{ identity }, locks] = await Promise.all([getSite(), getLocks()]);
  const [pageRows, projectRows, postRows, collectionRows, entryRows] = await db.batch([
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
    db.select().from(collections).orderBy(asc(collections.position), asc(collections.createdAt)),
    db.select({ collectionId: entries.collectionId, slug: entries.slug, title: entries.title, values: entries.values }).from(entries).orderBy(asc(entries.position), desc(entries.createdAt)),
  ]);
  const own = (id: string) => entryRows.filter((entry) => entry.collectionId === id);
  const names = (items: { tags: string[] }[]) => countTags(items).map(({ tag }) => tag);
  return {
    links: [
      ...pageRows.flatMap(({ slug, title, sections }) => [
        { group: "Pages", label: title, href: `/${slug}` },
        ...parseSections(sections)
          .filter((section) => section.style.anchor)
          .map((section) => ({
            group: "Pages",
            label: `${title}, ${truncate(sectionTitle(section), 40)}`,
            href: `/${slug}#${section.style.anchor}`,
          })),
      ]),
      ...(identity.resume ? [{ group: "Pages", label: "Résumé", href: RESUME_PATH }] : []),
      ...projectRows.map(({ slug, title }) => ({ group: "Projects", label: title, href: projectHref(slug) })),
      ...postRows.map(({ slug, title }) => ({ group: "Posts", label: title, href: postHref(slug) })),
      ...collectionRows
        .filter((collection) => collection.pages)
        .flatMap((collection) => own(collection.id).map((entry) => ({ group: collection.name, label: entry.title, href: entryHref(collection, entry) }))),
    ],
    projects: projectRows.map(({ id, title, cover, status }) => ({ id, title, cover, status })),
    projectTags: names(projectRows),
    postTags: names(postRows),
    tools: names(projectRows.map(({ tools }) => ({ tags: tools }))),
    collections: collectionRows.map(({ id, name, fields }) => ({
      id,
      name,
      fields,
      tags: Object.fromEntries(
        fields.filter((field) => field.kind === "tags").map((field) => [field.id, names(own(id).map(({ values }) => ({ tags: readValue("tags", values[field.id]) })))]),
      ),
    })),
    locks: locks.map(({ id, name }) => ({ id, name })),
  };
}
