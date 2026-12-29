"use server";

import { and, eq, sql } from "drizzle-orm";
import { redirect } from "next/navigation";
import { getDb } from "@/db";
import { collections, entries, pages } from "@/db/schema";
import {
  collectionDraft, convertValue, entryDraft, entryHref, singularOf, type CollectionDraft, type EntryDraft, type EntryField, type Values,
} from "@/lib/content/collections";
import { createSection } from "@/lib/content/sections";
import { STARTERS } from "@/lib/content/starters";
import { EMPTY_SEO, type ImageValue, type RawSection } from "@/lib/content/values";
import { newId } from "@/lib/id";
import { readableName, slugify } from "@/lib/text";
import { asOwner, Problem, type Result } from "@/server/auth";
import { cleanValues } from "@/server/collections";
import { below, claimSlug, freeSlug, keepOldAddress, reclaimAddress, refreshSite } from "@/server/publish";

async function findCollection(id: string) {
  const db = await getDb();
  const [collection] = await db.select().from(collections).where(eq(collections.id, id)).limit(1);
  if (!collection) throw new Problem("This collection no longer exists. It may have been deleted in another tab.");
  return collection;
}

async function findEntry(id: string) {
  const db = await getDb();
  const [found] = await db
    .select({ entry: entries, collection: collections })
    .from(entries)
    .innerJoin(collections, eq(entries.collectionId, collections.id))
    .where(eq(entries.id, id))
    .limit(1);
  if (!found) throw new Problem("This entry no longer exists. It may have been deleted in another tab.");
  return found;
}

// ── Collections ─────────────────────────────────────────────────────────────

/** Starts a collection, and a draft page that lists it when `page` is set. */
export async function createCollection(input: { name: string; starter: string; page: boolean }): Promise<Result<{ id: string }>> {
  return asOwner(async () => {
    const starter = STARTERS.find(({ id }) => id === input.starter) ?? STARTERS[0];
    const draft = collectionDraft.parse({ ...starter, name: input.name || starter.name });
    if (!draft.name) throw new Problem("Give the collection a name.");
    const db = await getDb();
    const id = newId();
    const slug = await freeSlug(collections, slugify(draft.name));
    const now = new Date();
    const [{ next }] = await db.select({ next: sql<number>`coalesce(max(${collections.position}), 0) + 1` }).from(collections);
    const singular = draft.name === starter.name ? starter.singular : singularOf(draft.name);
    await db.insert(collections).values({ ...draft, id, slug, singular, position: next, createdAt: now, updatedAt: now });
    await reclaimAddress(below(slug));
    if (input.page) await insertPage(draft.name, slug, id, starter.section);
    refreshSite();
    return { id };
  });
}

async function insertPage(title: string, wanted: string, collection: string, look: (typeof STARTERS)[number]["section"] = {}): Promise<string> {
  const db = await getDb();
  const id = newId();
  const slug = await freeSlug(pages, wanted);
  const now = new Date();
  const section = createSection("collection", { ...look, collection, heading: title }) as unknown as RawSection;
  await db.insert(pages).values({ id, slug, title, status: "draft", sections: [section], seo: EMPTY_SEO, createdAt: now, updatedAt: now });
  await reclaimAddress(`/${slug}`);
  return id;
}

/** A draft page that lists a collection which isn't on any page yet. */
export async function createCollectionPage(collectionId: string): Promise<Result<{ id: string }>> {
  return asOwner(async () => {
    const { id, name, slug, fields } = await findCollection(collectionId);
    // The starting point it was made from is long forgotten, but its fields still say what suits it.
    const starter = STARTERS.find((starter) => starter.id !== "blank" && starter.fields.every((field) => fields.some((own) => own.id === field.id && own.kind === field.kind)));
    const page = await insertPage(name, slug, id, starter?.section);
    refreshSite();
    return { id: page };
  });
}

/** `base` guards against overwriting a newer copy. */
export async function saveCollection(input: { id: string; draft: CollectionDraft; base: number; force?: boolean }): Promise<Result<{ slug: string; at: number }>> {
  return asOwner(async () => {
    const draft = collectionDraft.parse(input.draft);
    if (!draft.name) throw new Problem("Give the collection a name.");
    const current = await findCollection(input.id);
    if (current.updatedAt.getTime() > input.base && !input.force) {
      throw new Problem("This collection was changed in another tab or on another device since you opened it.", "conflict");
    }
    const slug = await claimSlug(collections, slugify(draft.slug), current.id);
    const now = new Date();
    const db = await getDb();
    await db.batch([
      db.update(collections).set({ ...draft, slug, updatedAt: now }).where(eq(collections.id, current.id)),
      ...(await reshaped(current.id, current.fields, draft.fields)).map(({ id, values }) => db.update(entries).set({ values }).where(eq(entries.id, id))),
    ]);
    if (slug !== current.slug) await keepOldAddress(below(current.slug), below(slug));
    refreshSite();
    return { slug, at: now.getTime() };
  });
}

/** What entries hold once their fields have changed kind or gone away. */
async function reshaped(collectionId: string, before: EntryField[], after: EntryField[]): Promise<{ id: string; values: Values }[]> {
  if (before.every((field) => after.some(({ id, kind }) => id === field.id && kind === field.kind))) return [];
  const db = await getDb();
  const rows = await db.select({ id: entries.id, values: entries.values }).from(entries).where(eq(entries.collectionId, collectionId));
  const kindBefore = (id: string) => before.find((field) => field.id === id)?.kind;
  return rows.map(({ id, values }) => ({
    id,
    values: Object.fromEntries(
      after.filter((field) => Object.hasOwn(values, field.id)).map((field) => [field.id, convertValue(values[field.id], kindBefore(field.id) ?? field.kind, field.kind)]),
    ),
  }));
}

export async function reorderCollections(ids: string[]): Promise<Result> {
  return asOwner(async () => {
    const db = await getDb();
    const [first, ...rest] = ids.slice(0, 200).map((id, position) => db.update(collections).set({ position }).where(eq(collections.id, String(id))));
    if (first) await db.batch([first, ...rest]);
    refreshSite();
    return null;
  });
}

/** Deletes a collection with everything in it. From its own pages, that also leads back to the list. */
export async function deleteCollection(id: string, toList = false): Promise<Result> {
  return asOwner(async () => {
    const db = await getDb();
    await db.batch([db.delete(entries).where(eq(entries.collectionId, id)), db.delete(collections).where(eq(collections.id, id))]);
    refreshSite();
    if (toList) redirect("/admin/collections");
    return null;
  });
}

// ── Entries ─────────────────────────────────────────────────────────────────

/** Starts a draft with nothing but a name. */
export async function createEntry(collectionId: string, name: string): Promise<Result<{ id: string }>> {
  return asOwner(async () => {
    const collection = await findCollection(collectionId);
    const { title } = entryDraft.parse({ title: name });
    if (!title) throw new Problem(`Give the ${collection.singular} a name.`);
    const db = await getDb();
    const id = newId();
    const slug = await freeSlug({ entriesOf: collection }, slugify(title));
    const now = new Date();
    // New ones go first.
    const [{ first }] = await db
      .select({ first: sql<number>`coalesce(min(${entries.position}), 0) - 1` })
      .from(entries)
      .where(eq(entries.collectionId, collection.id));
    await db.insert(entries).values({
      id,
      collectionId: collection.id,
      slug,
      title,
      values: cleanValues(collection.fields, {}),
      status: "draft",
      position: first,
      seo: EMPTY_SEO,
      createdAt: now,
      updatedAt: now,
    });
    await reclaimAddress(entryHref(collection, { slug }));
    refreshSite();
    return { id };
  });
}

export async function saveEntry(input: { id: string; draft: EntryDraft; base: number; force?: boolean }): Promise<Result<{ slug: string; at: number }>> {
  return asOwner(async () => {
    const { values, ...draft } = entryDraft.parse(input.draft);
    const { entry, collection } = await findEntry(input.id);
    if (!draft.title) throw new Problem(`Give the ${collection.singular} a name.`);
    if (entry.updatedAt.getTime() > input.base && !input.force) {
      throw new Problem(`This ${collection.singular} was changed in another tab or on another device since you opened it.`, "conflict");
    }
    const wanted = slugify(draft.slug);
    const place = { entriesOf: collection };
    // An address that only follows the name may be numbered; one that was typed is taken as it is or refused.
    const slug = wanted === slugify(draft.title) ? await freeSlug(place, wanted, entry.id) : await claimSlug(place, wanted, entry.id);
    const now = new Date();
    const db = await getDb();
    await db
      .update(entries)
      .set({ ...draft, slug, values: cleanValues(collection.fields, values), updatedAt: now })
      .where(eq(entries.id, entry.id));
    if (slug !== entry.slug) await keepOldAddress(entryHref(collection, entry), entryHref(collection, { slug }));
    refreshSite();
    return { slug, at: now.getTime() };
  });
}

export async function setEntryStatus(id: string, status: "draft" | "published"): Promise<Result> {
  return asOwner(async () => {
    const { entry } = await findEntry(id);
    const db = await getDb();
    await db
      .update(entries)
      .set({ status: status === "published" ? "published" : "draft", updatedAt: new Date() })
      .where(eq(entries.id, entry.id));
    refreshSite();
    return null;
  });
}

export async function reorderEntries(collectionId: string, ids: string[]): Promise<Result> {
  return asOwner(async () => {
    const db = await getDb();
    const [first, ...rest] = ids
      .slice(0, 2000)
      .map((id, position) => db.update(entries).set({ position }).where(and(eq(entries.id, String(id)), eq(entries.collectionId, collectionId))));
    if (first) await db.batch([first, ...rest]);
    refreshSite();
    return null;
  });
}

export async function duplicateEntry(id: string): Promise<Result<{ id: string }>> {
  return asOwner(async () => {
    const { entry, collection } = await findEntry(id);
    const db = await getDb();
    const now = new Date();
    const copy = {
      ...entry,
      id: newId(),
      title: `${entry.title} (copy)`,
      slug: await freeSlug({ entriesOf: collection }, `${entry.slug}-copy`),
      status: "draft" as const,
      createdAt: now,
      updatedAt: now,
    };
    await db.insert(entries).values(copy);
    refreshSite();
    return { id: copy.id };
  });
}

/** Makes every draft in a collection public. */
export async function publishDrafts(collectionId: string): Promise<Result> {
  return asOwner(async () => {
    const db = await getDb();
    await db
      .update(entries)
      .set({ status: "published", updatedAt: new Date() })
      .where(and(eq(entries.collectionId, collectionId), eq(entries.status, "draft")));
    refreshSite();
    return null;
  });
}

/** One draft for every picture, named after it. Handy for photos. */
export async function createEntriesFrom(collectionId: string, pictures: { name: string; image: NonNullable<ImageValue> }[]): Promise<Result<{ count: number }>> {
  return asOwner(async () => {
    const collection = await findCollection(collectionId);
    const field = collection.fields.find(({ kind }) => kind === "picture") ?? collection.fields.find(({ kind }) => kind === "pictures");
    if (!field) throw new Problem("This collection has no field for a picture.");
    const db = await getDb();
    const [{ first }] = await db
      .select({ first: sql<number>`coalesce(min(${entries.position}), 0)` })
      .from(entries)
      .where(eq(entries.collectionId, collection.id));
    const now = new Date();
    const chosen = pictures.slice(0, 200);
    // One at a time, because each address has to steer clear of the one before.
    for (const [i, { name, image }] of chosen.entries()) {
      const { title } = entryDraft.parse({ title: image.alt || readableName(name) });
      await db.insert(entries).values({
        id: newId(),
        collectionId: collection.id,
        slug: await freeSlug({ entriesOf: collection }, slugify(title)),
        title: title || "Untitled",
        values: cleanValues(collection.fields, { [field.id]: field.kind === "pictures" ? [image] : image }),
        status: "draft",
        position: first - chosen.length + i,
        seo: EMPTY_SEO,
        createdAt: now,
        updatedAt: now,
      });
    }
    refreshSite();
    return { count: chosen.length };
  });
}

/** From its own form, deleting also leads back to the list. */
export async function deleteEntry(id: string, toList = false): Promise<Result> {
  return asOwner(async () => {
    const { entry } = await findEntry(id);
    const db = await getDb();
    await db.delete(entries).where(eq(entries.id, entry.id));
    refreshSite();
    if (toList) redirect(`/admin/collections/${entry.collectionId}`);
    return null;
  });
}
