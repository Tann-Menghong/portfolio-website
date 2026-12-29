import { describe, expect, it, vi } from "vitest";
import { chosenDate, postDraft, projectDraft } from "@/lib/content/entries";
import { countTags } from "@/lib/content/cards";
import { LABEL_GROUPS, LABELS, parseSite } from "@/lib/content/site";
import { columnsForName, composeName, composeShapes, DEFAULT_PAIRS } from "@/site/art/mosaic";
import { hasNotice } from "@/site/frame/notice";
import { MODE_KEY, NOTICE_KEY, rememberScript } from "@/site/remember";

describe("projects and posts", () => {
  it("tidies what the form sends", () => {
    const project = projectDraft.parse({
      title: "  Tide clock ",
      tags: ["Web", "Web", " ", 4, "Maps"],
      links: [{ label: "", href: "" }, { label: "Visit", href: "/x" }, "broken"],
      gallery: [null, { src: "" }, { src: "/media/a/b.webp" }],
      status: "live",
    });
    expect(project.title).toBe("Tide clock");
    expect(project.tags).toEqual(["Web", "Maps"]);
    expect(project.links).toEqual([{ label: "Visit", href: "/x", newTab: false }]);
    expect(project.gallery.map((image) => image.src)).toEqual(["/media/a/b.webp"]);
    expect(project.status).toBe("draft");
    expect(postDraft.parse({ title: "Hi", publishedAt: "tomorrow" }).publishedAt).toBeNull();
  });

  it("tells a draft without a date from one with a date", () => {
    const createdAt = new Date(1000);
    expect(chosenDate({ status: "draft", createdAt, publishedAt: createdAt })).toBeNull();
    expect(chosenDate({ status: "draft", createdAt, publishedAt: new Date(5000) })).toBe(5000);
    expect(chosenDate({ status: "published", createdAt, publishedAt: createdAt })).toBe(1000);
  });

  it("counts tags, most used first", () => {
    expect(countTags([{ tags: ["b", "a"] }, { tags: ["b"] }, { tags: ["c"] }]).map(({ tag }) => tag)).toEqual(["b", "a", "c"]);
  });
});

describe("site settings", () => {
  it("puts every bit of wording in exactly one group", () => {
    const grouped = LABEL_GROUPS.flatMap((group) => group.keys);
    expect([...grouped].sort()).toEqual(Object.keys(LABELS).sort());
  });

  it("is complete even when nothing, or nonsense, is stored", () => {
    const empty = parseSite({});
    expect(empty.labels.formSend).toBe("Send message");
    expect(empty.header.layout).toBe("bar");
    const odd = parseSite({ labels: { formSend: " ", menu: "Menú" }, header: [], identity: { socials: [{ platform: "myspace", url: "x" }, 7] }, seo: null });
    expect(odd.labels.formSend).toBe("Send message");
    expect(odd.labels.menu).toBe("Menú");
    expect(odd.identity.socials).toMatchObject([{ platform: "website", url: "x" }]);
  });
});

describe("the announcement bar", () => {
  const site = (header: Record<string, unknown>) => parseSite({ header, seo: { timeZone: "Asia/Tokyo" } });

  it("shows while there are words for it", () => {
    expect(hasNotice(site({}))).toBe(false);
    expect(hasNotice(site({ noticeText: "  " }))).toBe(false);
    expect(hasNotice(site({ noticeText: "Back in May" }))).toBe(true);
  });

  it("stays through its last day where the owner is", () => {
    vi.useFakeTimers({ now: new Date("2027-03-31T14:59:00Z") });
    const until = site({ noticeText: "Back in May", noticeUntil: "2027-03-31" });
    expect(hasNotice(until)).toBe(true);
    // One minute later it is April in Tokyo.
    vi.setSystemTime(new Date("2027-03-31T15:00:00Z"));
    expect(hasNotice(until)).toBe(false);
    vi.useRealTimers();
  });

  it("ignores a last day that isn’t a date", () => {
    expect(site({ noticeText: "Hi", noticeUntil: "soon" }).header.noticeUntil).toBe("");
  });
});

describe("what a visitor's browser remembers", () => {
  it("is only read when the site uses it", () => {
    expect(rememberScript({ mode: false, notice: false, locks: false })).toBeNull();
    expect(rememberScript({ mode: true, notice: false, locks: false })).not.toContain(NOTICE_KEY);
    const both = rememberScript({ mode: true, notice: true, locks: false })!;
    const dataset: Record<string, string> = {};
    const run = (stored: Record<string, string>) =>
      new Function("document", "localStorage", both)({ documentElement: { dataset } }, { getItem: (key: string) => stored[key] ?? null });
    run({ [MODE_KEY]: "purple" });
    expect(dataset).toEqual({});
    run({ [MODE_KEY]: "dark", [NOTICE_KEY]: "abc" });
    expect(dataset).toEqual({ mode: "dark", notice: "abc" });
  });

  it("knows who has been let into something, and the owner", () => {
    const script = rememberScript({ mode: false, notice: false, locks: true })!;
    const knows = (cookie: string) => {
      const dataset: Record<string, string> = {};
      new Function("document", script)({ cookie, documentElement: { dataset } });
      return "known" in dataset;
    };
    expect(["", "a=1; portfolio_known=0", "my_portfolio_known=1"].map(knows)).toEqual([false, false, false]);
    expect(["portfolio_known=1", "a=1; portfolio_known=1; b=2", "a=1; portfolio_owner=1"].map(knows)).toEqual([true, true, true]);
  });
});

describe("artwork", () => {
  const letters = (name: string, cols: number) => composeName(name, { cols });

  it("spells a name, one word to a row", () => {
    const { rows, tiles } = letters("Ada Lovelace", 4);
    expect(rows).toBe(3);
    expect(tiles).toHaveLength(12);
    expect(tiles.map((tile) => tile.letter)).toEqual([true, true, true, false, ...Array(8).fill(true)]);
  });

  it("can run on into spare rows without changing the name", () => {
    const plain = composeName("Ada Lovelace", { cols: 4 });
    const taller = composeName("Ada Lovelace", { cols: 4, spareRows: 2 });
    expect(taller.tiles).toEqual(plain.tiles);
    expect(plain.spare).toEqual([]);
    expect(taller.spare).toHaveLength(8);
    expect(taller.spare.some((tile) => tile.letter)).toBe(false);
    // The first spare row takes the last row of the name into account.
    taller.spare.slice(0, 4).forEach((tile, i) => expect(tile.ground).not.toBe(taller.tiles[8 + i].ground));
  });

  it("keeps words whole in a wide band", () => {
    const spell = (name: string) => {
      const { cols, tiles } = composeName(name, { cols: columnsForName(name, "band") });
      const marks = tiles.map((tile) => (tile.letter ? "x" : "."));
      return Array.from({ length: marks.length / cols }, (_, row) => marks.slice(row * cols, (row + 1) * cols).join(""));
    };
    expect(spell("Mara Johannes")).toEqual(["xxxx....", "xxxxxxxx"]);
    expect(spell("Alexandra Montgomery")).toEqual(["xxxxxxxxx.", "xxxxxxxxxx"]);
    expect(spell("Nguyen Thi Minh Khai")).toEqual(["xxxxxx.xxx", "xxxx.xxxx."]);
  });

  it("is the same every time for the same name", () => {
    expect(letters("Ada Lovelace", 4)).toEqual(letters("Ada Lovelace", 4));
    expect(composeShapes("one", { cols: 4, rows: 3 })).not.toEqual(composeShapes("two", { cols: 4, rows: 3 }));
  });

  it("uses a real font for letters it can’t draw, without splitting them", () => {
    const { tiles } = letters("ខ្មែរ", 3);
    const drawn = tiles.filter((tile) => tile.letter);
    expect(drawn.map((tile) => tile.text).join("")).toBe("ខ្មែរ");
    expect(letters("Ólafur", 3).tiles.filter((tile) => tile.letter).every((tile) => tile.path)).toBe(true);
  });

  it("never draws a shape in the color behind it", () => {
    for (const seed of ["a", "b", "c", "d"]) {
      for (const tile of composeShapes(seed, { cols: 6, rows: 6, pairs: DEFAULT_PAIRS })) expect(tile.ground).not.toBe(tile.figure);
    }
  });
});
