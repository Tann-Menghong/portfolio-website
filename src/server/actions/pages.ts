"use server";

import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { pages, revisions, settings } from "@/db/schema";
import { SITE_SCHEMAS, type Design } from "@/lib/content/site";
import type { Section } from "@/lib/content/sections";
import { TEMPLATES } from "@/lib/content/templates";
import { EMPTY_SEO, seoValue, type RawSection, type SeoValue } from "@/lib/content/values";
import { newId } from "@/lib/id";
import { cleanPath } from "@/lib/text";
import { asOwner, Problem, type Result } from "@/server/auth";
import { cleanSections } from "@/server/clean";
import { getSite } from "@/server/content";
import { listVersions, readVersion, remember } from "@/server/history";
import { addressBeforeHome, claimSlug, freeSlug, keepOldAddress, reclaimAddress, refreshSite, swapHomeAddresses } from "@/server/publish";

export type PageDraft = {
  title: string;
  slug: string;
  status: "draft" | "published";
  seo: SeoValue;
  sections: Section[];
  /** The password it asks for, or nothing. */
  lock: string;
};

const stored = (sections: Section[]) => sections as unknown as RawSection[];

async function findPage(id: string) {
  const db = await getDb();
  const [page] = await db.select().from(pages).where(eq(pages.id, id)).limit(1);
  if (!page) throw new Problem("This page no longer exists. It may have been deleted in another tab.");
  return page;
}

export async function createPage(input: { title: string; template: string }): Promise<Result<{ id: string }>> {
  return asOwner(async () => {
    const template = TEMPLATES.find((t) => t.id === input.template) ?? TEMPLATES[0];
    const title = input.title.trim().slice(0, 120) || template.title;
    const db = await getDb();
    const id = newId();
    const slug = await freeSlug(pages, cleanPath(title));
    const now = new Date();
    await db.insert(pages).values({
      id,
      slug,
      title,
      status: "draft",
      sections: stored(template.create()),
      seo: EMPTY_SEO,
      createdAt: now,
      updatedAt: now,
    });
    await reclaimAddress(`/${slug}`);
    refreshSite();
    return { id };
  });
}

/**
 * Saves the page and, when it changed, the design shared by every page.
 * `base` is when the editor last read or saved them; a newer copy on the server
 * means another tab got there first, and nothing is replaced without asking.
 */
export async function saveEditor(input: {
  id: string;
  page: PageDraft | null;
  design: Design | null;
  base: number;
  force?: boolean;
}): Promise<Result<{ at: number; slug: string }>> {
  return asOwner(async () => {
    const db = await getDb();
    const current = await findPage(input.id);
    const now = new Date();
    let slug = current.slug;

    const designRows = await db.select().from(settings);
    const designChanged = Math.max(
      0,
      ...designRows.filter((row) => row.key === "theme" || row.key === "header" || row.key === "footer").map((row) => row.updatedAt.getTime()),
    );
    const stale = (input.page && current.updatedAt.getTime() > input.base) || (input.design && designChanged > input.base);
    if (stale && !input.force) throw new Problem("This was changed in another tab or on another device since you opened it.", "conflict");

    if (input.page) {
      const title = input.page.title.trim().slice(0, 120);
      if (!title) throw new Problem("Give the page a name.");
      const home = current.slug === "";
      slug = home ? "" : await claimSlug(pages, cleanPath(input.page.slug), current.id);
      const next = {
        title,
        slug,
        status: home || input.page.status === "published" ? ("published" as const) : ("draft" as const),
        seo: seoValue.parse(input.page.seo),
        sections: stored(cleanSections(input.page.sections)),
      };
      const { lock } = input.page;
      await db
        .update(pages)
        .set({ ...next, lock: typeof lock === "string" ? lock : current.lock, updatedAt: now })
        .where(eq(pages.id, current.id));
      if (slug !== current.slug) await keepOldAddress(`/${current.slug}`, `/${slug}`);
      const { title: t, slug: s, status, seo, sections } = current;
      await remember(
        { entity: "page", entityId: current.id },
        { data: { title: t, slug: s, status, seo, sections }, at: current.updatedAt },
        { data: next, at: now },
      );
    }

    if (input.design) {
      const site = await getSite();
      const before: Design = { theme: site.theme, header: site.header, footer: site.footer };
      const after: Design = {
        theme: SITE_SCHEMAS.theme.parse(input.design.theme),
        header: SITE_SCHEMAS.header.parse(input.design.header),
        footer: SITE_SCHEMAS.footer.parse(input.design.footer),
      };
      for (const key of ["theme", "header", "footer"] as const) {
        const value = after[key];
        await db
          .insert(settings)
          .values({ key, value, updatedAt: now })
          .onConflictDoUpdate({ target: settings.key, set: { value, updatedAt: now } });
      }
      await remember({ entity: "design", entityId: "site" }, { data: before, at: new Date(designChanged || now.getTime() - 1) }, { data: after, at: now });
    }

    refreshSite();
    return { at: now.getTime(), slug };
  });
}

export async function duplicatePage(id: string): Promise<Result<{ id: string }>> {
  return asOwner(async () => {
    const page = await findPage(id);
    const db = await getDb();
    const now = new Date();
    const copy = {
      ...page,
      id: newId(),
      title: `${page.title} (copy)`,
      slug: await freeSlug(pages, page.slug ? `${page.slug}-copy` : cleanPath(`${page.title} copy`)),
      status: "draft" as const,
      sections: page.sections.map((section) => ({ ...section, id: newId() })),
      createdAt: now,
      updatedAt: now,
    };
    await db.insert(pages).values(copy);
    refreshSite();
    return { id: copy.id };
  });
}

export async function setPageStatus(id: string, status: "draft" | "published"): Promise<Result> {
  return asOwner(async () => {
    const page = await findPage(id);
    if (page.slug === "" && status === "draft") throw new Problem("The home page is always public.");
    const db = await getDb();
    await db.update(pages).set({ status, updatedAt: new Date() }).where(eq(pages.id, id));
    refreshSite();
    return null;
  });
}

/** Swaps which page visitors land on first. The old home page keeps its content under its own address. */
export async function makeHomePage(id: string): Promise<Result> {
  return asOwner(async () => {
    const page = await findPage(id);
    if (page.slug === "") return null;
    const db = await getDb();
    const now = new Date();
    const [home] = await db.select().from(pages).where(eq(pages.slug, ""));
    const moved = home ? await freeSlug(pages, (await addressBeforeHome()) || cleanPath(home.title), home.id) : "";
    await db.batch([
      db.update(pages).set({ slug: moved, updatedAt: now }).where(eq(pages.slug, "")),
      db.update(pages).set({ slug: "", status: "published", updatedAt: now }).where(eq(pages.id, id)),
    ]);
    await swapHomeAddresses(moved, page.slug);
    refreshSite();
    return null;
  });
}

export async function deletePage(id: string): Promise<Result> {
  return asOwner(async () => {
    const page = await findPage(id);
    if (page.slug === "") throw new Problem("This is your home page. Make another page the home page first, then delete this one.");
    const db = await getDb();
    const { header, footer } = await getSite();
    const without = <T extends { links: { href: string }[] }>(part: T) => ({ ...part, links: part.links.filter((link) => link.href !== `/${page.slug}`) });
    const now = new Date();
    await db.batch([
      db.delete(revisions).where(eq(revisions.entityId, id)),
      db.delete(pages).where(eq(pages.id, id)),
      ...[{ key: "header", part: header }, { key: "footer", part: footer }]
        .filter(({ part }) => part.links.some((link) => link.href === `/${page.slug}`))
        .map(({ key, part }) => db.update(settings).set({ value: without(part), updatedAt: now }).where(eq(settings.key, key))),
    ]);
    refreshSite();
    return null;
  });
}

// ── History ─────────────────────────────────────────────────────────────────

export type Version = { id: string; at: number };

export async function getVersions(pageId: string): Promise<Result<{ page: Version[]; design: Version[] }>> {
  return asOwner(async () => {
    const [page, design] = await Promise.all([
      listVersions({ entity: "page", entityId: pageId }),
      listVersions({ entity: "design", entityId: "site" }),
    ]);
    return { page, design };
  });
}

/** Everything but the password: going back to an old version must never open a page that is closed now. */
export async function getPageVersion(pageId: string, versionId: string): Promise<Result<Omit<PageDraft, "lock">>> {
  return asOwner(async () => {
    const data = (await readVersion({ entity: "page", entityId: pageId }, versionId)) as Partial<PageDraft> | null;
    if (!data) throw new Problem("That version is no longer kept.");
    return {
      title: String(data.title ?? ""),
      slug: String(data.slug ?? ""),
      status: data.status === "published" ? "published" : "draft",
      seo: seoValue.parse(data.seo),
      sections: cleanSections(data.sections),
    };
  });
}

export async function getDesignVersion(versionId: string): Promise<Result<Design>> {
  return asOwner(async () => {
    const data = (await readVersion({ entity: "design", entityId: "site" }, versionId)) as Partial<Design> | null;
    if (!data) throw new Problem("That version is no longer kept.");
    return {
      theme: SITE_SCHEMAS.theme.parse(data.theme ?? {}),
      header: SITE_SCHEMAS.header.parse(data.header ?? {}),
      footer: SITE_SCHEMAS.footer.parse(data.footer ?? {}),
    };
  });
}

export async function showInMenu(pageId: string, show: boolean): Promise<Result> {
  return asOwner(async () => {
    const page = await findPage(pageId);
    const { header } = await getSite();
    const href = `/${page.slug}`;
    const others = header.links.filter((link) => link.href !== href);
    const links = show ? [...others, { id: newId(), label: page.title, href, newTab: false }] : others;
    const db = await getDb();
    const now = new Date();
    const value = { ...header, links };
    await db
      .insert(settings)
      .values({ key: "header", value, updatedAt: now })
      .onConflictDoUpdate({ target: settings.key, set: { value, updatedAt: now } });
    refreshSite();
    return null;
  });
}
