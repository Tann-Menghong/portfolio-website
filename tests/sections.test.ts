import { describe, expect, it } from "vitest";
import type { Field } from "@/lib/content/fields";
import { createSection, pageSummary, parseSection, parseSections, SECTION_TYPES, SECTIONS, sectionTitle } from "@/lib/content/sections";
import { TEMPLATES } from "@/lib/content/templates";
import { EDGES, sectionStyle } from "@/lib/content/values";
import { STYLE_GROUPS } from "@/admin/editor/design-fields";
import { edgeProps } from "@/site/edges";

const stored = <T>(value: T): T => JSON.parse(JSON.stringify(value));

describe.each(SECTION_TYPES)("%s section", (type) => {
  const { schema, fields } = SECTIONS[type];

  it("has a control for everything it stores", () => {
    const stores = Object.keys(schema.shape).sort();
    const edits = [...new Set((fields as readonly Field[]).map((field) => field.name))].sort();
    expect(edits).toEqual(stores);
  });

  it("survives being saved and loaded", () => {
    const section = stored(createSection(type));
    expect(parseSection(section)).toEqual(section);
  });

  it("falls back to something usable when its data is damaged", () => {
    const junk = Object.fromEntries(Object.keys(schema.shape).map((name) => [name, { nonsense: [1, null] }]));
    const section = parseSection({ id: "a", type, props: junk, style: "loud" });
    expect(section?.type).toBe(type);
    expect(section?.style.tone).toBe("plain");
    expect(parseSection(stored(section))).toEqual(section);
  });
});

describe("section style", () => {
  it("has a control for everything it stores", () => {
    const edits = STYLE_GROUPS.flatMap((group) => group.fields.map((field) => field.name));
    expect([...edits].sort()).toEqual(Object.keys(sectionStyle.shape).sort());
  });

  it("falls back to something usable when its data is damaged", () => {
    const { style } = parseSection({ id: "a", type: "text", props: {}, style: { tone: "loud", color: "red;}", image: 7, veil: 900, edge: "torn", height: null } })!;
    expect(style).toMatchObject({ tone: "plain", image: null, veil: 100, edge: "straight", height: "auto" });
    expect(style.color).toMatch(/^#[0-9a-f]{6}$/);
  });

  it("draws every edge but the straight one", () => {
    expect(edgeProps("straight")).toEqual({});
    for (const edge of EDGES.slice(1)) {
      const { style, ...attributes } = edgeProps(edge);
      expect(attributes["data-cut"], edge).toMatch(/^(wide|repeat)$/);
      // It sits inside url("…") in a style attribute.
      expect(style?.["--cut-shape"], edge).toMatch(/^url\("data:image\/svg\+xml,[^"\s]+"\)$/);
    }
  });
});

describe("pages", () => {
  it("skips section types that no longer exist", () => {
    const sections = parseSections([createSection("text"), { id: "x", type: "carousel-from-2019", props: {} }, null, "text"]);
    expect(sections.map((section) => section.type)).toEqual(["text"]);
    expect(parseSections("nope")).toEqual([]);
    expect(parseSection({ type: "constructor" })).toBeNull();
  });

  it("names a section after its heading, or its kind without one", () => {
    expect(sectionTitle(createSection("text", { heading: " My story " }))).toBe("My story");
    expect(sectionTitle(createSection("text", { heading: "" }))).toBe(SECTIONS.text.label);
    expect(sectionTitle(createSection("marquee", { words: ["One", "Two"] }))).toBe("One, Two");
    expect(sectionTitle(createSection("picture", { caption: "The studio" }))).toBe("The studio");
  });

  it("summarizes a page from its first visible words", () => {
    const hidden = { ...createSection("hero", { text: "Hidden" }), hidden: true };
    expect(pageSummary([hidden, createSection("contact", { text: "Say hello" })])).toBe("Say hello");
    expect(pageSummary([])).toBe("");
  });

  it.each(TEMPLATES.map((template) => [template.label, template] as const))("%s template makes a valid page", (_, template) => {
    const sections = template.create();
    expect(sections.length).toBeGreaterThan(0);
    expect(new Set(sections.map((section) => section.id)).size).toBe(sections.length);
    expect(parseSections(stored(sections))).toEqual(stored(sections));
  });
});
