import "./helpers/database";
import { signIn, signOut } from "./helpers/owner";
import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";
import sitemap from "@/app/sitemap";
import { getDb, schema } from "@/db";
import { collectionDraft, entryDraft, type CollectionDraft } from "@/lib/content/collections";
import { parseSections } from "@/lib/content/sections";
import {
  createCollection, createCollectionPage, createEntriesFrom, createEntry, deleteCollection, deleteEntry, duplicateEntry, publishDrafts, reorderEntries,
  saveCollection, saveEntry, setEntryStatus,
} from "@/server/actions/collections";
import type { Result } from "@/server/auth";
import { restoreContent, streamBackup } from "@/server/backup";
import { getCatalog, getEntryByPath, getListPaths } from "@/server/content";
import { countUsed, findUses } from "@/server/media";
import { claimSlug, freeSlug, movedTo } from "@/server/publish";

const { collections, entries, pages } = schema;

/** The answer of an action that should have worked. */
async function done<T>(action: Promise<Result<T>>): Promise<T> {
  const result = await action;
  if (!result.ok) throw new Error(result.error);
  return result.data;
}
/** What an action that should have refused says. */
async function refused(action: Promise<Result<unknown>>): Promise<string> {
  const result = await action;
  if (result.ok) throw new Error("This should have been refused.");
  return result.error;
}

const collection = async (id: string) => (await (await getDb()).select().from(collections).where(eq(collections.id, id)))[0];
const entry = async (id: string) => (await (await getDb()).select().from(entries).where(eq(entries.id, id)))[0];
const setup = async (id: string, change: (draft: CollectionDraft) => Partial<CollectionDraft>, base = Date.now()) => {
  const draft = collectionDraft.parse(await collection(id));
  return saveCollection({ id, draft: { ...draft, ...change(draft) }, base });
};
const fill = async (id: string, change: Partial<Parameters<typeof saveEntry>[0]["draft"]>) => {
  const row = await entry(id);
  return saveEntry({ id, draft: { ...entryDraft.parse(row), ...change }, base: row.updatedAt.getTime() });
};

let talks = "";
let first = "";

beforeAll(async () => {
  await signIn();
  talks = (await done(createCollection({ name: "Talks", starter: "talks", page: true }))).id;
  first = (await done(createEntry(talks, "Designing for slow days"))).id;
});

describe("collections", () => {
  it("start with fields, and a draft page that lists them", async () => {
    const row = await collection(talks);
    expect(row).toMatchObject({ slug: "talks", name: "Talks", singular: "talk", pages: true });
    expect(row.fields.map(({ id }) => id)).toContain("event");
    const [page] = await (await getDb()).select().from(pages).where(eq(pages.slug, "talks"));
    expect(page.status).toBe("draft");
    const [section] = parseSections(page.sections);
    expect(section).toMatchObject({ type: "collection", props: { collection: talks, heading: "Talks", order: "date:down" } });
    // Drafts aren't where "back to the list" may lead.
    expect((await getListPaths()).collection(talks).path).toBeNull();
  });

  it("take a word of your own, and suit the page to it later", async () => {
    const { id } = await done(createCollection({ name: "Workshops", starter: "events", page: false }));
    expect(await collection(id)).toMatchObject({ slug: "workshops", singular: "workshop" });
    const { id: page } = await done(createCollectionPage(id));
    const [row] = await (await getDb()).select().from(pages).where(eq(pages.id, page));
    expect(parseSections(row.sections)[0]).toMatchObject({ props: { collection: id, order: "date:up" } });
    await done(deleteCollection(id));
    expect(await collection(id)).toBeUndefined();
  });

  it("are only for the owner", async () => {
    signOut();
    expect(await refused(createCollection({ name: "Mine", starter: "blank", page: false }))).toContain("signed out");
    expect(await refused(deleteCollection(talks))).toContain("signed out");
    await signIn();
    expect(await collection(talks)).toBeDefined();
  });
});

describe("entries", () => {
  it("start as drafts, the newest first", async () => {
    const { id } = await done(createEntry(talks, "Second"));
    const [a, b] = [await entry(first), await entry(id)];
    expect(a).toMatchObject({ status: "draft", slug: "designing-for-slow-days" });
    expect(b.position).toBeLessThan(a.position);
    await done(reorderEntries(talks, [first, id]));
    expect((await entry(first)).position).toBeLessThan((await entry(id)).position);
    expect(await refused(createEntry(talks, "  "))).toBe("Give the talk a name.");
    await done(deleteEntry(id));
  });

  it("are cleaned on their way in", async () => {
    await done(
      fill(first, {
        status: "published",
        values: { event: " Calm Conf ", date: "2027-13-01", notes: '<p onclick="x()">Hi<script>alert(1)</script></p>', gone: "x" },
      }),
    );
    const { values } = await entry(first);
    expect(values).toMatchObject({ event: "Calm Conf", date: "", notes: "<p>Hi</p>" });
    expect(values).not.toHaveProperty("gone");
  });

  it("don’t overwrite a newer copy unless told to", async () => {
    const row = await entry(first);
    const old = { id: first, draft: { ...entryDraft.parse(row), title: "Old copy" }, base: row.updatedAt.getTime() - 1 };
    expect(await saveEntry(old)).toMatchObject({ ok: false, code: "conflict" });
    await done(saveEntry({ ...old, draft: entryDraft.parse(row), force: true }));
  });

  it("are public only once they are published, on a site that lists them", async () => {
    const listed = async () => (await getCatalog()).collections.find(({ id }) => id === talks)?.entries.map(({ slug }) => slug);
    expect(await listed()).toEqual(["designing-for-slow-days"]);
    const address = async () => (await sitemap()).map(({ url }) => new URL(url).pathname).filter((path) => path.startsWith("/talks/"));
    expect(await address()).toEqual(["/talks/designing-for-slow-days"]);
    expect((await getEntryByPath("talks/designing-for-slow-days"))?.entry.id).toBe(first);

    await done(setEntryStatus(first, "draft"));
    expect(await listed()).toEqual([]);
    expect(await address()).toEqual([]);
    expect(await getEntryByPath("talks/designing-for-slow-days")).toBeNull();
    await done(publishDrafts(talks));
    expect(await listed()).toHaveLength(1);

    await done(setup(talks, () => ({ pages: false })));
    expect(await address()).toEqual([]);
    expect(await getEntryByPath("talks/designing-for-slow-days")).toBeNull();
    expect(await listed()).toHaveLength(1);
    await done(setup(talks, () => ({ pages: true })));
  });

  it("can be made from pictures, all at once", async () => {
    const { id } = await done(createCollection({ name: "Photos", starter: "photos", page: false }));
    const image = (n: number, alt = "") => ({ src: `/media/pic${n}/a.webp`, alt, width: 3, height: 2 });
    const { count } = await done(
      createEntriesFrom(id, [{ name: "yellow_house-02", image: image(1) }, { name: "x", image: image(2, "The pier") }, { name: "The pier", image: image(3) }]),
    );
    expect(count).toBe(3);
    const made = await (await getDb()).select().from(entries).where(eq(entries.collectionId, id)).orderBy(entries.position);
    expect(made.map(({ title, slug, status }) => [title, slug, status])).toEqual([
      ["Yellow house 02", "yellow-house-02", "draft"],
      ["The pier", "the-pier", "draft"],
      ["The pier", "the-pier-2", "draft"],
    ]);
    expect(await refused(createEntriesFrom(talks, [{ name: "a", image: image(4) }]))).toContain("no field for a picture");
    // A picture that is on an entry counts as used.
    expect(await countUsed(["pic1", "pic9"])).toBe(1);
    expect(await findUses("pic2")).toEqual([{ label: "The pier", href: `/admin/collections/${id}/${made[1].id}` }]);
    await done(deleteCollection(id));
    expect(await countUsed(["pic1"])).toBe(0);
  });
});

describe("changing fields", () => {
  it("converts what entries hold, and forgets what has no field any more", async () => {
    await done(fill(first, { values: { event: "Sea, Travel", place: "Turku", summary: "One\nTwo" } }));
    await done(
      setup(talks, ({ fields }) => ({
        fields: fields.filter(({ id }) => id !== "place").map((field) => (field.id === "event" ? { ...field, kind: "tags" } : field.id === "summary" ? { ...field, kind: "rich" } : field)),
      })),
    );
    const { values } = await entry(first);
    expect(values).toMatchObject({ event: ["Sea", "Travel"], summary: "<p>One</p><p>Two</p>" });
    expect(values).not.toHaveProperty("place");
  });

  it("leaves entries alone when fields are only renamed, moved or added", async () => {
    const before = (await entry(first)).values;
    await done(setup(talks, ({ fields }) => ({ fields: [...fields].reverse().map((field) => ({ ...field, label: `${field.label}!` })) })));
    expect((await entry(first)).values).toEqual(before);
  });

  it("notices when someone else was faster", async () => {
    expect(await setup(talks, () => ({ name: "Mine" }), 1)).toMatchObject({ ok: false, code: "conflict" });
    expect((await collection(talks)).name).toBe("Talks");
  });
});

describe("addresses of entries", () => {
  it("are numbered when they follow the name, and refused when typed", async () => {
    const { id } = await done(duplicateEntry(first));
    expect(await entry(id)).toMatchObject({ title: "Designing for slow days (copy)", slug: "designing-for-slow-days-copy", status: "draft" });
    expect((await done(fill(id, { title: "Designing for slow days", slug: "designing-for-slow-days" }))).slug).toBe("designing-for-slow-days-2");
    expect(await refused(fill(id, { title: "Another", slug: "designing-for-slow-days" }))).toContain("already in use");
    await done(deleteEntry(id));
  });

  it("keep working after an entry or its whole collection has moved", async () => {
    await done(fill(first, { slug: "slow-days" }));
    expect(await movedTo("/talks/designing-for-slow-days")).toBe("/talks/slow-days");
    await done(setup(talks, () => ({ slug: "speaking" })));
    expect(await movedTo("/talks/slow-days")).toBe("/speaking/slow-days");
    // Its list is a page of its own, and stays where it is.
    expect(await movedTo("/talks")).toBeNull();
    expect((await getEntryByPath("speaking/slow-days"))?.entry.id).toBe(first);
    await done(setup(talks, () => ({ slug: "talks" })));
    expect(await movedTo("/talks/slow-days")).toBeNull();
    expect(await movedTo("/speaking/slow-days")).toBe("/talks/slow-days");
  });

  it("stay clear of the site’s own and of each other", async () => {
    expect(await refused(setup(talks, () => ({ slug: "admin" })))).toContain("used by the site itself");
    expect(await refused(setup(talks, () => ({ slug: "projects" })))).toContain("belong to your projects");
    await expect(claimSlug(pages, "talks/extra", null)).rejects.toThrow("belong to “Talks”");
    expect(await claimSlug(pages, "talks/2027/extra", null)).toBe("talks/2027/extra");
    // No number makes these free, so they come out as one word instead.
    expect(await freeSlug(pages, "projects/mine")).toBe("projects-mine");
    expect(await freeSlug(pages, "talks/mine")).toBe("talks-mine");
    expect(await freeSlug(pages, "admin/mine")).toBe("admin-mine");
    expect(await freeSlug(collections, "constructor")).toBe("constructor");
  });
});

describe("a backup", () => {
  type Line = { table: string; row: Record<string, unknown> };
  async function backup(): Promise<Record<string, Record<string, unknown>[]>> {
    const text = await new Response(streamBackup()).text();
    const lines = text.trim().split("\n").slice(1).map((line) => JSON.parse(line) as Line);
    return Object.fromEntries(["settings", "pages", "projects", "posts", "collections", "entries"].map((name) => [name, lines.filter(({ table }) => table === name).map(({ row }) => row)]));
  }
  const withoutStamp = <T extends { updatedAt: Date }>(rows: T[]) => rows.map(({ updatedAt: _, ...row }) => row);

  it("brings collections and entries back", async () => {
    const db = await getDb();
    const before = [withoutStamp(await db.select().from(collections)), withoutStamp(await db.select().from(entries))];
    const saved = await backup();
    await done(deleteCollection(talks));
    expect(await restoreContent(saved)).toMatchObject({ collections: 1 });
    expect([withoutStamp(await db.select().from(collections)), withoutStamp(await db.select().from(entries))]).toEqual(before);
  });

  it("drops entries of a collection it doesn’t have, and cleans the rest", async () => {
    const saved = await backup();
    const [row] = saved.entries;
    saved.entries = [
      { ...row, values: { summary: "<p>Hi<script>x</script></p>", unknown: 1 } },
      { ...row, id: "stray123", collectionId: "nowhere1" },
    ];
    await restoreContent(saved);
    const left = await (await getDb()).select().from(entries);
    expect(left.map(({ id }) => id)).toEqual([first]);
    expect(left[0].values).toMatchObject({ summary: "<p>Hi</p>" });
    expect(left[0].values).not.toHaveProperty("unknown");
  });

  it("from before there were collections still works", async () => {
    const { collections: _, entries: __, ...old } = await backup();
    expect(await restoreContent(old)).toMatchObject({ collections: 0 });
    expect(await (await getDb()).select().from(entries)).toEqual([]);
  });
});
