import "./helpers/database";
import { signIn, signOut } from "./helpers/owner";
import { refresh } from "next/cache";
import { eq } from "drizzle-orm";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import SitePage, { generateMetadata as describePage } from "@/app/(site)/[[...slug]]/page";
import ProjectPage, { generateMetadata as describeProject } from "@/app/(site)/projects/[slug]/page";
import sitemap from "@/app/sitemap";
import { getDb, schema } from "@/db";
import { createSection } from "@/lib/content/sections";
import { EMPTY_SEO } from "@/lib/content/values";
import { parseLocks, suggestPassword } from "@/lib/locks";
import { createLock, deleteLock, saveLock } from "@/server/actions/locks";
import { duplicatePage, getPageVersion, getVersions, saveEditor } from "@/server/actions/pages";
import { open } from "@/server/actions/unlock";
import { getEditorData, listLocks } from "@/server/admin";
import type { Result } from "@/server/auth";
import { restoreContent, streamBackup } from "@/server/backup";
import { getCatalog } from "@/server/content";
import { getLibrary } from "@/server/library";
import { LOCKS_KEY, mayOpen } from "@/server/locks";

vi.mock("next/navigation", async (original) => ({ ...(await original<typeof import("next/navigation")>()), usePathname: () => "/" }));

const { attempts, pages, projects, settings } = schema;
const SECRET = "The numbers nobody may see";

async function done<T>(action: Promise<Result<T>>): Promise<T> {
  const result = await action;
  if (!result.ok) throw new Error(result.error);
  return result.data;
}
async function refused(action: Promise<Result<unknown>>): Promise<string> {
  const result = await action;
  if (result.ok) throw new Error("This should have been refused.");
  return result.error;
}

const ask = async (kind: "page" | "project", id: string, password = "") => {
  const form = new FormData();
  for (const [name, value] of Object.entries({ kind, id, password })) form.set(name, value);
  const answer = await open(null, form);
  if (!answer) throw new Error("An answer was expected.");
  return "problem" in answer ? answer.problem : renderToStaticMarkup(answer.content);
};
const setLock = async (table: typeof pages | typeof projects, id: string, lock: string) => (await getDb()).update(table as typeof pages).set({ lock }).where(eq(table.id, id));

let clients = "";
let recruiters = "";

beforeAll(async () => {
  await signIn();
  clients = (await done(createLock({ name: " Clients ", password: " harbor-maple-27 " }))).id;
  recruiters = (await done(createLock({ name: "Recruiters", password: "hire mara 2027" }))).id;
  const db = await getDb();
  const now = new Date();
  const page = { title: "Case study", status: "published" as const, sections: [createSection("hero", { heading: "Case study", text: SECRET })], seo: EMPTY_SEO, createdAt: now, updatedAt: now };
  await db.insert(pages).values([
    { ...page, id: "case", slug: "case", lock: clients },
    { ...page, id: "prices", slug: "prices", title: "Prices", lock: clients },
    { ...page, id: "draft", slug: "draft", status: "draft", lock: clients },
    { ...page, id: "open", slug: "open" },
  ]);
  const [{ id }] = await db.select({ id: projects.id }).from(projects).limit(1);
  await db.update(projects).set({ slug: "secret", title: "Secret project", summary: "In a few words", body: `<p>${SECRET}</p>`, lock: recruiters }).where(eq(projects.id, id));
});

beforeEach(async () => {
  signOut();
  await (await getDb()).delete(attempts);
});

const projectId = async () => (await (await getDb()).select().from(projects).where(eq(projects.slug, "secret")))[0].id;

describe("passwords", () => {
  it("are kept as hashes, under a name of their own", async () => {
    await signIn();
    const [row] = await (await getDb()).select().from(settings).where(eq(settings.key, LOCKS_KEY));
    expect(parseLocks(row.value).map(({ name }) => name)).toEqual(["Clients", "Recruiters"]);
    expect(JSON.stringify(row.value)).not.toContain("harbor");
    expect((await getLibrary()).locks).toEqual([{ id: clients, name: "Clients" }, { id: recruiters, name: "Recruiters" }]);
    expect(await refused(createLock({ name: "clients", password: "long enough" }))).toContain("already have");
    expect(await refused(createLock({ name: " ", password: "long enough" }))).toContain("name");
    expect(await refused(createLock({ name: "Friends", password: " abc " }))).toContain("6 characters");
  });

  it("are only made and changed by the owner", async () => {
    for (const attempt of [createLock({ name: "Mine", password: "let me in please" }), saveLock({ id: clients, name: "Mine", password: "let me in please" }), deleteLock(clients)]) {
      expect(await refused(attempt)).toContain("signed out");
    }
    expect((await (await getDb()).select().from(settings).where(eq(settings.key, LOCKS_KEY)))[0].value).toHaveLength(2);
  });

  it("are suggested in words that are easy to say", () => {
    const some = Array.from({ length: 200 }, suggestPassword);
    for (const one of some) expect(one).toMatch(/^([a-z]+)-(?!\1-)[a-z]+-\d\d$/);
    expect(new Set(some).size).toBeGreaterThan(190);
  });
});

describe("a page with a password", () => {
  it("opens for whoever knows it, and then every page that shares it", async () => {
    expect(await ask("page", "case")).toBe("ask");
    expect(await ask("page", "case", "harbor-maple-28")).toBe("wrong");
    expect(await ask("page", "case")).toBe("ask");
    expect(await ask("page", "case", " harbor-maple-27 ")).toContain(SECRET);
    expect(await ask("page", "case")).toContain(SECRET);
    expect(await ask("page", "prices")).toContain(SECRET);
    expect(await ask("project", await projectId())).toBe("ask");
    expect(await ask("project", await projectId(), "harbor-maple-27")).toBe("wrong");
    expect(await ask("project", await projectId(), "hire mara 2027")).toContain(SECRET);
  });

  it("shows only its name until then", async () => {
    const page = renderToStaticMarkup(await SitePage({ params: Promise.resolve({ slug: ["case"] }) }));
    expect(page).toContain("Case study");
    expect(page).toContain("You need a password to see this.");
    expect(page).not.toContain(SECRET);
    const project = renderToStaticMarkup(await ProjectPage({ params: Promise.resolve({ slug: "secret" }) }));
    expect(project).toContain("In a few words");
    expect(project).not.toContain(SECRET);
    expect(project).not.toContain("ld+json");
    expect(renderToStaticMarkup(await SitePage({ params: Promise.resolve({ slug: ["open"] }) }))).toContain(SECRET);
  });

  it("isn’t quoted or offered to search engines", async () => {
    const page = await describePage({ params: Promise.resolve({ slug: ["case"] }) });
    const db = await getDb();
    await db.update(projects).set({ summary: "" }).where(eq(projects.slug, "secret"));
    const project = await describeProject({ params: Promise.resolve({ slug: "secret" }) });
    await db.update(projects).set({ summary: "In a few words" }).where(eq(projects.slug, "secret"));
    for (const metadata of [page, project]) {
      expect(JSON.stringify(metadata)).not.toContain(SECRET);
      expect(metadata.robots).toMatchObject({ index: false });
    }
    expect(JSON.stringify(await describePage({ params: Promise.resolve({ slug: ["open"] }) }))).toContain(SECRET);
    const map = (await sitemap()).map(({ url }) => new URL(url).pathname);
    expect(map).toContain("/open");
    expect(map).not.toContain("/case");
    expect(map).not.toContain("/projects/secret");
  });

  it("is marked in lists, without saying which password it needs", async () => {
    const { projects } = await getCatalog();
    expect(projects.filter(({ locked }) => locked).map(({ slug }) => slug)).toEqual(["secret"]);
    expect(JSON.stringify(projects)).not.toContain(recruiters);
  });

  it("asks everyone again once the password changes, but not for a new name", async () => {
    await ask("page", "case", "harbor-maple-27");
    const visitor = await mayOpen(clients);
    expect(visitor).toBe(true);
    await signIn();
    await done(saveLock({ id: clients, name: "Old clients", password: "" }));
    expect((await listLocks()).map(({ name, uses }) => [name, uses.map(({ title }) => title)])).toEqual([["Old clients", ["Case study", "Prices", "Case study"]], ["Recruiters", ["Secret project"]]]);
    signOut();
    await ask("page", "case", "harbor-maple-27");
    expect(await mayOpen(clients)).toBe(true);

    // Only the visitor's own cookies are left, not the owner's.
    const { cookies } = await import("next/headers");
    const jar = await cookies();
    const key = jar.get(`portfolio_key_${clients}`)!.value;
    await signIn();
    await done(saveLock({ id: clients, name: "Clients", password: "a brand new one" }));
    signOut();
    jar.set(`portfolio_key_${clients}`, key);
    expect(await ask("page", "case")).toBe("ask");
    expect(await ask("page", "case", "harbor-maple-27")).toBe("wrong");
    expect(await ask("page", "case", "a brand new one")).toContain(SECRET);
    await signIn();
    await done(saveLock({ id: clients, name: "Clients", password: "harbor-maple-27" }));
  });

  it("is always open for the owner, and shut for everyone else when its password is gone", async () => {
    await setLock(pages, "case", "nowhere");
    expect(await ask("page", "case", "harbor-maple-27")).toBe("wrong");
    await signIn();
    expect(await ask("page", "case")).toContain(SECRET);
    await setLock(pages, "case", clients);
  });

  it("stops guessing after a while", async () => {
    for (let i = 0; i < 10; i++) expect(await ask("page", "case", `guess ${i}`)).toBe("wrong");
    expect(await ask("page", "case", "harbor-maple-27")).toBe("limited");
    // Looking at the page again isn't a guess.
    expect(await ask("page", "case")).toBe("ask");
  });

  it("isn’t there at all before it is published, whatever is typed", async () => {
    vi.mocked(refresh).mockClear();
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await ask("page", "draft", "harbor-maple-27")).toBe("failed");
    expect(await ask("page", "nope", "harbor-maple-27")).toBe("failed");
    expect(refresh).toHaveBeenCalledTimes(2);
  });
});

describe("in the admin", () => {
  beforeEach(signIn);

  it("a password can’t be deleted while something asks for it", async () => {
    expect(await refused(deleteLock(clients))).toBe("“Case study” and 2 more still ask for this password. Change that there first.");
    expect(await refused(deleteLock(recruiters))).toBe("“Secret project” still asks for this password. Change that there first.");
    const { id } = await done(createLock({ name: "Nobody", password: "long enough" }));
    await done(deleteLock(id));
    expect(await listLocks()).toHaveLength(2);
  });

  it("copies ask for the same one, and earlier versions never open a page", async () => {
    const { id } = await done(duplicatePage("case"));
    const data = (await getEditorData(id))!;
    expect(data.doc.page.lock).toBe(clients);
    const save = (change: object) => done(saveEditor({ id, page: { ...data.doc.page, ...change }, design: null, base: Date.now() }));
    await save({ title: "Opened", lock: "" });
    expect((await getEditorData(id))!.doc.page.lock).toBe("");
    await save({ title: "Closed" });
    const versions = await done(getVersions(id));
    for (const { id: version } of versions.page) expect(await done(getPageVersion(id, version))).not.toHaveProperty("lock");
    expect((await getEditorData(id))!.doc.page.lock).toBe(clients);
    await (await getDb()).delete(pages).where(eq(pages.id, id));
  });

  it("a backup keeps closed pages closed", async () => {
    const rows: Record<string, unknown[]> = {};
    for (const line of (await new Response(streamBackup()).text()).trim().split("\n").slice(1)) {
      const { table, row } = JSON.parse(line);
      (rows[table] ??= []).push(row);
    }
    const db = await getDb();
    await db.delete(settings).where(eq(settings.key, LOCKS_KEY));
    await setLock(pages, "case", "");
    await restoreContent(rows);
    signOut();
    expect(await ask("page", "case")).toBe("ask");
    expect(await ask("project", await projectId(), "hire mara 2027")).toContain(SECRET);
  });
});
