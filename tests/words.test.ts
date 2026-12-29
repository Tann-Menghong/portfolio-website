import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { FOOTER, HEADER, type Place } from "@/admin/editor/protocol";
import { describeWords, readWords, writeWords } from "@/admin/editor/words";
import type { Field } from "@/lib/content/fields";
import { createSection, SECTION_TYPES, SECTIONS, type Section } from "@/lib/content/sections";
import { parseSite, type Site } from "@/lib/content/site";
import { artPairs } from "@/lib/theme/css";
import type { RenderContext } from "@/site/context";
import { SiteFrame } from "@/site/frame/frame";
import { PageSections } from "@/site/sections";

type Values = Record<string, unknown>;

/** Fills every field, so everything a section can show is on the page. */
function filled(fields: readonly Field[], values: Values, mark = ""): Values {
  const next = { ...values };
  for (const field of fields) {
    const name = `${mark}${field.name}`;
    if (field.kind === "text" && !["url", "place"].includes(field.name)) next[field.name] = `Words for ${name}`;
    if (field.kind === "textarea") next[field.name] = `Words for ${name}\nand a second line\n\nand a paragraph`;
    if (field.kind === "link") next[field.name] = { label: `Words for ${name}`, href: "/contact", newTab: false };
    if (field.kind === "href") next[field.name] = "/contact";
    if (field.kind === "toggle") next[field.name] = true;
    if (field.kind === "list") next[field.name] = [1, 2].map((i) => filled(field.fields, { ...field.create(), id: `${field.name}${i}` }, `${name}${i}.`));
  }
  return next;
}

/** Every version of a section that looks different: one for each option of each choice. */
function versions(type: Section["type"]): Section[] {
  const { fields } = SECTIONS[type] as { fields: readonly Field[] };
  const base = createSection(type);
  const props = filled(fields, base.props as Values);
  const choices = fields.flatMap((field) => (field.kind === "choice" || field.kind === "select" ? field.options.map(({ value }) => ({ [field.name]: value })) : []));
  return [{}, ...choices].map((choice) => ({ ...base, props: { ...props, ...choice } }) as Section);
}

type Found = Place & { shown: string };

/** Reads the markup the way the editor's preview reads the page. */
function clickable(html: string): Found[] {
  const found: Found[] = [];
  const open: { attributes: Record<string, string>; words?: Found }[] = [];
  const decode = (text: string) => text.replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
  for (const [, close, tag, rest, text] of html.matchAll(/<(\/?)([a-z0-9]+)((?:[^>"]|"[^"]*")*)>|([^<]+)/gi)) {
    if (text) {
      for (const { words } of open) if (words) words.shown += decode(text);
    } else if (close) {
      open.pop();
    } else {
      const attributes = Object.fromEntries([...rest.matchAll(/([a-z-]+)="([^"]*)"/gi)].map(([, name, value]) => [name, decode(value)]));
      const near = (name: string) => (attributes[name] ? attributes : open.findLast((element) => element.attributes[name])?.attributes);
      const entry = near("data-item");
      const words = attributes["data-words"]
        ? {
            target: near("data-part") ? (near("data-part")!["data-part"] === "header" ? HEADER : FOOTER) : (near("data-section")?.["data-section"] ?? ""),
            field: (entry ?? attributes)["data-field"],
            path: attributes["data-words"],
            ...(entry ? { item: entry["data-item"] } : {}),
            shown: "",
          }
        : undefined;
      if (words) found.push(words);
      // React closes these itself.
      if (!rest.endsWith("/") && !["br", "hr", "img", "input"].includes(tag)) open.push({ attributes, words });
      else if (tag === "br") for (const { words: around } of open) if (around) around.shown += " ";
    }
  }
  return found;
}

const plain = (text: string) => text.replace(/\s+/g, "");
const context = (site: Site): RenderContext => ({ site, catalog: { projects: [], posts: [], collections: [], today: "2027-03-31" }, pairs: artPairs(site.theme), preview: true });
const site = parseSite({});

describe("words that can be changed on the page", () => {
  it.each(SECTION_TYPES)("lead to the right text in a %s section", (type) => {
    for (const section of versions(type)) {
      const page = { sections: [section], site };
      const found = clickable(renderToStaticMarkup(createElement(PageSections, { sections: [section], ctx: context(site) })));
      const { fields } = SECTIONS[type] as { fields: readonly Field[] };
      if (fields.some(({ name }) => name === "heading")) expect(found.map(({ path }) => path)).toContain("heading");
      for (const { shown, ...place } of found) {
        const text = readWords(page, place);
        expect(plain(shown), JSON.stringify(place)).toBe(plain(text ?? "nothing stored"));
        expect(describeWords(page, place), JSON.stringify(place)).not.toBeNull();
        const changed = writeWords(page, place, "New words");
        expect(readWords(changed, place)).toBe("New words");
        expect(writeWords(changed, place, text!)).toEqual(page);
      }
    }
  });

  it("lead to the right text in the header and footer", () => {
    const full = parseSite({
      identity: { name: "Mara Lindqvist" },
      header: { links: [{ id: "a", label: "Work", href: "https://example.com/work" }], buttonLabel: "Hire me", buttonHref: "/contact", noticeText: "Closed in July" },
      footer: { layout: "columns", text: "Made by hand", copyright: "© {year} {name}", links: [{ id: "b", label: "Imprint", href: "https://example.com/imprint" }] },
    });
    const page = { sections: [], site: full };
    const found = clickable(renderToStaticMarkup(createElement(SiteFrame, { ctx: context(full), children: null })));
    expect([...new Set(found.map((place) => `${place.target} ${place.field} ${place.path}`))].sort()).toEqual([
      "part:footer copyright copyright",
      "part:footer links label",
      "part:footer text text",
      "part:header buttonLabel buttonLabel",
      "part:header links label",
      "part:header noticeText noticeText",
    ]);
    for (const { shown, ...place } of found) {
      const text = readWords(page, place)!;
      if (place.path === "copyright") expect(text).toContain("{year}");
      else expect(shown).toBe(text);
      expect(describeWords(page, place)).not.toBeNull();
    }
  });
});

describe("changing words", () => {
  const section = createSection("services");
  const other = createSection("cta");
  const page = { sections: [section, other], site };
  const [first, second] = (section.props as { items: { id: string; title: string }[] }).items;
  const place: Place = { target: section.id, field: "items", item: second.id, path: "title" };

  it("touches nothing else", () => {
    const next = writeWords(page, place, "Something new");
    expect(next.site).toBe(page.site);
    expect(next.sections[1]).toBe(other);
    expect((next.sections[0].props as { items: { title: string }[] }).items.map((item) => item.title).slice(0, 2)).toEqual([first.title, "Something new"]);
  });

  it("leaves the page as it is when the words are the same, or the place is gone", () => {
    expect(writeWords(page, place, second.title)).toBe(page);
    for (const gone of [{ ...place, item: "gone" }, { ...place, target: "gone" }, { ...place, field: "gone" }, { ...place, path: "gone.label" }]) {
      expect(readWords(page, gone)).toBeNull();
      expect(writeWords(page, gone, "Lost")).toBe(page);
    }
  });

  it("only takes plain text", () => {
    expect(describeWords(page, { target: other.id, field: "heading", path: "heading" })).toEqual({ label: "Heading", lines: true });
    expect(describeWords(page, { target: other.id, field: "primary", path: "primary.label" })?.lines).toBe(false);
    expect(describeWords(page, { target: other.id, field: "showArt", path: "showArt" })).toBeNull();
    expect(describeWords(page, { target: section.id, field: "items", path: "items" })).toBeNull();
  });
});
