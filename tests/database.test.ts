import "./helpers/database";
import { readFileSync } from "node:fs";
import { eq } from "drizzle-orm";
import { generateSQLiteDrizzleJson, generateSQLiteMigration } from "drizzle-kit/api";
import { describe, expect, it } from "vitest";
import { getDb, schema } from "@/db";
import { SITE_SCHEMAS } from "@/lib/content/site";
import { parseSections } from "@/lib/content/sections";
import { EMPTY_SEO } from "@/lib/content/values";
import { newId } from "@/lib/id";
import { lookOf } from "@/lib/theme/looks";
import { PRESETS } from "@/lib/theme/presets";
import { restoreContent, restoreMediaRows, streamBackup } from "@/server/backup";
import { getLooks, LOOKS_KEY } from "@/server/looks";
import { addressBeforeHome, claimSlug, freeSlug, keepOldAddress, movedTo, reclaimAddress, swapHomeAddresses } from "@/server/publish";

const { pages, projects, posts, settings, media, mediaFiles, users } = schema;

describe("a new database", () => {
  it("has the tables the code expects", async () => {
    const journal = JSON.parse(readFileSync("drizzle/meta/_journal.json", "utf8")) as { entries: { idx: number }[] };
    const latest = String(journal.entries.at(-1)!.idx).padStart(4, "0");
    const migrated = JSON.parse(readFileSync(`drizzle/meta/${latest}_snapshot.json`, "utf8"));
    const current = await generateSQLiteDrizzleJson(schema, migrated.id);
    // If this fails, run: npm run db:generate
    expect(await generateSQLiteMigration(migrated, current)).toEqual([]);
  });

  it("starts with a complete site and no account", async () => {
    const db = await getDb();
    expect(await db.select().from(users)).toEqual([]);
    const all = await db.select().from(pages);
    expect(all.map((page) => page.slug)).toContain("");
    for (const page of all) {
      expect(page.status).toBe("published");
      expect(parseSections(page.sections)).toEqual(page.sections);
    }
    const [work, writing] = [await db.select().from(projects), await db.select().from(posts)];
    expect(work.length).toBeGreaterThan(0);
    expect([...work, ...writing].every((entry) => entry.sample)).toBe(true);
    const keys = (await db.select({ key: settings.key }).from(settings)).map((row) => row.key);
    expect(keys.every((key) => key in SITE_SCHEMAS)).toBe(true);
  });
});

describe("addresses", () => {
  it("numbers an address that is taken, and refuses one typed on purpose", async () => {
    const [{ slug, id }] = await (await getDb()).select().from(projects).limit(1);
    expect(await freeSlug(projects, slug)).toBe(`${slug}-2`);
    expect(await freeSlug(projects, slug, id)).toBe(slug);
    expect(await freeSlug(projects, "")).toBe("untitled");
    await expect(claimSlug(projects, slug, null)).rejects.toThrow("already in use");
    await expect(claimSlug(pages, "", null)).rejects.toThrow("Add an address");
  });

  it("keeps pages off the site’s own addresses", async () => {
    await expect(claimSlug(pages, "admin/secret", null)).rejects.toThrow("used by the site itself");
    await expect(claimSlug(pages, "projects/mine", null)).rejects.toThrow("belong to your projects");
    expect(await claimSlug(pages, "work/2024", null)).toBe("work/2024");
    expect(await freeSlug(pages, "media")).toBe("media-2");
  });

  it("follows a page through several names", async () => {
    await keepOldAddress("/one", "/two");
    await keepOldAddress("/two", "/three");
    expect(await movedTo("/one")).toBe("/three");
    expect(await movedTo("/two")).toBe("/three");
    // Back to its first name: no loop
    await keepOldAddress("/three", "/one");
    expect(await movedTo("/one")).toBeNull();
    expect(await movedTo("/three")).toBe("/one");
    await reclaimAddress("/three");
    expect(await movedTo("/three")).toBeNull();
  });

  it("gives a page its address back when it stops being the home page", async () => {
    expect(await addressBeforeHome()).toBeNull();
    await swapHomeAddresses("home", "landing");
    expect(await movedTo("/landing")).toBe("/");
    expect(await addressBeforeHome()).toBe("landing");
    await swapHomeAddresses("landing", "home");
    expect(await movedTo("/landing")).toBeNull();
    expect(await addressBeforeHome()).toBe("home");
  });
});

describe("backup", () => {
  type Line = { table: string; row: Record<string, unknown> };
  const rowsOf = (lines: Line[], table: string) => lines.filter((line) => line.table === table).map((line) => line.row);

  async function backup(): Promise<Line[]> {
    const text = await new Response(streamBackup()).text();
    return text.trim().split("\n").slice(1).map((line) => JSON.parse(line) as Line);
  }

  it("brings everything back after a loss, and holds nothing secret", async () => {
    const db = await getDb();
    const image = { id: newId(), name: "Dusk", kind: "image" as const, mime: "image/webp", src: "/media/x/dusk.webp", size: 3, width: 1, height: 1, alt: "", createdAt: new Date() };
    await db.insert(media).values(image);
    await db.insert(mediaFiles).values({ mediaId: image.id, file: "dusk.webp", mime: "image/webp", data: Buffer.from([1, 2, 3]) });
    await db.insert(users).values({ id: newId(), email: "owner@example.com", passwordHash: "scrypt$secret", createdAt: new Date(), updatedAt: new Date() });

    const looks = [lookOf("abcd1234", "Evenings", PRESETS[2].theme)];
    await db.insert(settings).values({ key: LOOKS_KEY, value: looks, updatedAt: new Date() });

    const before = { pages: await db.select().from(pages), projects: await db.select().from(projects), posts: await db.select().from(posts) };
    const lines = await backup();
    expect(JSON.stringify(lines)).not.toMatch(/owner@example|scrypt/);
    expect(rowsOf(lines, "files")).toEqual([{ mediaId: image.id, file: "dusk.webp", mime: "image/webp", data: "AQID" }]);

    await db.delete(projects);
    await db.delete(media);
    await db.delete(settings).where(eq(settings.key, LOOKS_KEY));
    await db.update(pages).set({ title: "Broken", sections: [] });

    await restoreMediaRows(rowsOf(lines, "media"));
    const counts = await restoreContent(Object.fromEntries(["settings", "pages", "projects", "posts"].map((table) => [table, rowsOf(lines, table)])));
    expect(counts).toEqual({ pages: before.pages.length, projects: before.projects.length, posts: before.posts.length, collections: 0 });

    const withoutStamp = (rows: { id: string; updatedAt: Date }[]) =>
      rows.map(({ updatedAt: _, ...row }) => row).sort((a, b) => a.id.localeCompare(b.id));
    expect(withoutStamp(await db.select().from(pages))).toEqual(withoutStamp(before.pages));
    expect(withoutStamp(await db.select().from(projects))).toEqual(withoutStamp(before.projects));
    expect(withoutStamp(await db.select().from(posts))).toEqual(withoutStamp(before.posts));
    expect(await db.select().from(media).where(eq(media.id, image.id))).toHaveLength(1);
    expect(await db.select().from(users)).toHaveLength(1);
    expect(await getLooks()).toEqual(looks);
  });

  it("changes nothing when the file is damaged", async () => {
    const db = await getDb();
    const count = (await db.select().from(pages)).length;
    const page = { id: newId(), slug: "about", title: "About", sections: [], seo: EMPTY_SEO };
    for (const bad of [null, {}, { settings: [], pages: [{ title: 4 }], projects: [], posts: [] }, { settings: [], pages: [page], projects: [], posts: [] }]) {
      await expect(restoreContent(bad)).rejects.toThrow("nothing was changed");
    }
    expect(await db.select().from(pages)).toHaveLength(count);
  });
});
