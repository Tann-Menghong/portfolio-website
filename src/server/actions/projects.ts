"use server";

import { eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { projects } from "@/db/schema";
import { projectHref } from "@/lib/content/cards";
import { projectDraft, type ProjectDraft } from "@/lib/content/entries";
import { newId } from "@/lib/id";
import { slugify } from "@/lib/text";
import { asOwner, Problem, type Result } from "@/server/auth";
import { claimSlug, freeSlug, keepOldAddress, reclaimAddress, refreshSite } from "@/server/publish";
import { cleanRich } from "@/server/rich";

async function findProject(id: string) {
  const db = await getDb();
  const [project] = await db.select().from(projects).where(eq(projects.id, id)).limit(1);
  if (!project) throw new Problem("This project no longer exists. It may have been deleted in another tab.");
  return project;
}

/** Creates the project when `id` is null. `base` guards against overwriting a newer copy. */
export async function saveProject(input: {
  id: string | null;
  draft: ProjectDraft;
  base: number;
  force?: boolean;
}): Promise<Result<{ id: string; slug: string; at: number }>> {
  return asOwner(async () => {
    const draft = projectDraft.parse(input.draft);
    if (!draft.title) throw new Problem("Give the project a name.");
    const db = await getDb();
    const current = input.id ? await findProject(input.id) : null;
    if (current && current.updatedAt.getTime() > input.base && !input.force) {
      throw new Problem("This project was changed in another tab or on another device since you opened it.", "conflict");
    }
    const wanted = slugify(draft.slug);
    const slug = wanted ? await claimSlug(projects, wanted, input.id) : await freeSlug(projects, slugify(draft.title), input.id);
    const now = new Date();
    const values = { ...draft, slug, body: cleanRich(draft.body), sample: false, updatedAt: now };

    if (current) {
      await db.update(projects).set(values).where(eq(projects.id, current.id));
      if (slug !== current.slug) await keepOldAddress(projectHref(current.slug), projectHref(slug));
      refreshSite();
      return { id: current.id, slug, at: now.getTime() };
    }
    const id = newId();
    // New work goes first.
    const [{ first }] = await db.select({ first: sql<number>`coalesce(min(${projects.position}), 0) - 1` }).from(projects);
    await db.insert(projects).values({ ...values, id, position: first, createdAt: now });
    await reclaimAddress(projectHref(slug));
    refreshSite();
    return { id, slug, at: now.getTime() };
  });
}

export async function setProject(id: string, change: { status?: "draft" | "published"; featured?: boolean }): Promise<Result> {
  return asOwner(async () => {
    await findProject(id);
    const db = await getDb();
    await db
      .update(projects)
      .set({
        ...(change.status === "draft" || change.status === "published" ? { status: change.status } : {}),
        ...(typeof change.featured === "boolean" ? { featured: change.featured } : {}),
        updatedAt: new Date(),
      })
      .where(eq(projects.id, id));
    refreshSite();
    return null;
  });
}

export async function reorderProjects(ids: string[]): Promise<Result> {
  return asOwner(async () => {
    const db = await getDb();
    const [first, ...rest] = ids.slice(0, 1000).map((id, position) => db.update(projects).set({ position }).where(eq(projects.id, String(id))));
    if (first) await db.batch([first, ...rest]);
    refreshSite();
    return null;
  });
}

export async function duplicateProject(id: string): Promise<Result<{ id: string }>> {
  return asOwner(async () => {
    const project = await findProject(id);
    const db = await getDb();
    const now = new Date();
    const copy = {
      ...project,
      id: newId(),
      title: `${project.title} (copy)`,
      slug: await freeSlug(projects, `${project.slug}-copy`),
      status: "draft" as const,
      featured: false,
      sample: false,
      createdAt: now,
      updatedAt: now,
    };
    await db.insert(projects).values(copy);
    refreshSite();
    return { id: copy.id };
  });
}

export async function deleteProject(id: string): Promise<Result> {
  return asOwner(async () => {
    const db = await getDb();
    await db.delete(projects).where(eq(projects.id, id));
    refreshSite();
    return null;
  });
}
