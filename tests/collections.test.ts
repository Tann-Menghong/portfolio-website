import { describe, expect, it } from "vitest";
import {
  convertValue, coverOf, entryFields, FIELD_KINDS, filledIn, isBlank, numberText, dayText, readValue, readValues, singularOf, survives,
  type CollectionCard, type EntryField, type FieldKind, type Values,
} from "@/lib/content/collections";
import { chooseEntries, collectionOptions, filterChoices, groupEntries, type CollectionQuestion } from "@/lib/content/entry-lists";
import { createSection, SECTIONS } from "@/lib/content/sections";
import { STARTERS } from "@/lib/content/starters";
import { stripHtml } from "@/lib/text";

const kinds = Object.keys(FIELD_KINDS) as FieldKind[];
const picture = { src: "/media/a/one.webp", alt: "One", width: 30, height: 20 };
const fields = (...given: { id: string; kind: FieldKind; label?: string; options?: string; listed?: boolean }[]): EntryField[] => entryFields.parse(given);

/** Something typical for every kind of field. */
const EXAMPLES: { [K in FieldKind]: unknown } = {
  text: "Helsinki, Finland",
  long: "First line.\nSecond line.",
  rich: "<p>One &amp; two</p><ul><li>three</li></ul>",
  picture,
  pictures: [picture, { ...picture, src: "/media/b/two.webp" }],
  date: "2027-03-18",
  number: 1250.5,
  choice: "In person",
  tags: ["Travel", "Sea"],
  rating: 4,
  toggle: true,
  link: "https://example.com/slides",
  file: "/media/c/paper.pdf",
};

describe("what entries hold", () => {
  it("reads every kind of value back as it was, and nonsense as empty", () => {
    for (const kind of kinds) {
      expect(readValue(kind, EXAMPLES[kind])).toEqual(EXAMPLES[kind]);
      for (const nonsense of [undefined, null, {}, [], "", Number.NaN]) expect(isBlank(kind, readValue(kind, nonsense)), kind).toBe(true);
    }
    expect(readValue("date", "2027-02-31")).toBe("");
    expect(readValue("rating", 9)).toBe(5);
    expect(readValue("tags", [" Sea ", "Sea", 4, ""])).toEqual(["Sea"]);
    expect(readValue("toggle", "yes")).toBe(false);
  });

  it("keeps only what belongs to a field, and lists what is filled in in the owner’s order", () => {
    const own = fields({ id: "b", kind: "number" }, { id: "a", kind: "text" }, { id: "c", kind: "toggle" });
    expect(readValues(own, { a: "x", gone: "y" })).toEqual({ b: null, a: "x", c: false });
    expect(filledIn(own, { a: "x", b: 0 }).map(({ field, value }) => [field.id, value])).toEqual([["b", 0], ["a", "x"]]);
  });

  it("never gives two fields the same key", () => {
    const own = entryFields.parse([{ id: "a", kind: "text" }, { id: "a", kind: "date" }, { id: "not ok!", kind: "text" }]);
    expect(own).toHaveLength(2);
    expect(own[1].id).toMatch(/^[\w-]+$/);
  });

  it("takes the first picture there is as the cover", () => {
    const own = fields({ id: "one", kind: "picture" }, { id: "more", kind: "pictures" });
    expect(coverOf(own, { more: EXAMPLES.pictures })).toEqual(picture);
    expect(coverOf(own, {})).toBeNull();
  });
});

describe("changing the kind of a field", () => {
  const letters = (value: unknown) => stripHtml(typeof value === "string" ? value : JSON.stringify(value)).replace(/[^\p{L}\p{N}]/gu, "");

  it("keeps everything wherever the form says nothing gets lost", () => {
    for (const from of kinds) {
      for (const to of kinds) {
        const converted = convertValue(EXAMPLES[from], from, to);
        // Whatever comes out is a proper value of the new kind.
        expect(readValue(to, converted), `${from} to ${to}`).toEqual(converted);
        if (from !== to && survives(from, to)) expect(letters(converted), `${from} to ${to}`).toBe(letters(from === "picture" ? [EXAMPLES[from]] : EXAMPLES[from]));
      }
    }
  });

  it("makes the best of the rest", () => {
    expect(convertValue("12.5", "text", "number")).toBe(12.5);
    expect(convertValue("a dozen", "text", "number")).toBeNull();
    expect(convertValue("", "text", "number")).toBeNull();
    expect(convertValue("Sea, Travel", "text", "tags")).toEqual(["Sea", "Travel"]);
    expect(convertValue("a < b\n\nc", "long", "rich")).toBe("<p>a &lt; b</p><p>c</p>");
    expect(convertValue(EXAMPLES.rich, "rich", "long")).toBe("One & two\nthree");
    expect(convertValue(EXAMPLES.pictures, "pictures", "picture")).toEqual(picture);
    expect(convertValue(3, "rating", "text")).toBe("");
  });
});

describe("how values read", () => {
  it("writes numbers with what goes around them", () => {
    expect(numberText({ before: "$", after: "" }, 1200, "en")).toBe("$1,200");
    expect(numberText({ before: "$", after: "" }, 14.5, "en")).toBe("$14.50");
    expect(numberText({ before: "", after: "km" }, 42.2, "en")).toBe("42.2 km");
    expect(numberText({ before: "CHF", after: "" }, 80, "en")).toBe("CHF 80");
    expect(numberText({ before: "", after: "%" }, 5, "not a language")).toBe("5%");
  });

  it("shows a calendar day as the same day everywhere", () => {
    expect(dayText("2027-01-01", "en")).toBe("Jan 1, 2027");
    expect(dayText("2027-01-01", "de")).toBe("01.01.2027");
  });

  it("guesses what one of them is called", () => {
    expect(["Talks", "Recipes", "Studies", "Awards", "Sketches", "Boxes", "News stories"].map(singularOf)).toEqual([
      "talk", "recipe", "study", "award", "sketch", "box", "news story",
    ]);
    expect(["Press", "Archive", "Music"].map(singularOf)).toEqual(["entry", "entry", "entry"]);
  });
});

describe("which entries a section shows", () => {
  const own = fields(
    { id: "date", kind: "date" }, { id: "price", kind: "number" }, { id: "place", kind: "choice", options: "Online\nIn person" },
    { id: "tags", kind: "tags" }, { id: "free", kind: "toggle" }, { id: "city", kind: "text" },
  );
  const entry = (title: string, values: Values) => ({ id: title, slug: title, title, values });
  const collection: CollectionCard = {
    id: "c", slug: "events", name: "Events", singular: "event", pages: true, fields: own,
    entries: [
      entry("Workshop 10", { date: "2027-03-06", price: 85, place: "In person", tags: ["Maps", "Paper"], city: "Turku" }),
      entry("Öffnung", { date: "2025-06-20", place: "Online", tags: ["Paper"], free: true }),
      entry("workshop 2", { price: 0, tags: ["Maps"], city: "Turku" }),
      entry("Reading", { date: "2027-01-01", price: 9, place: "Somewhere else", city: "Bergen" }),
    ],
  };
  const pick = (choice: { order?: string; only?: string; limit?: number }, language = "en") =>
    chooseEntries({ order: "", only: "", limit: 0, ...choice }, collection, { today: "2027-01-01", language }).map(({ title }) => title);
  const [ten, opening, two, reading] = collection.entries.map(({ title }) => title);

  it("puts them in order, with empty ones last either way", () => {
    expect(pick({})).toEqual([ten, opening, two, reading]);
    expect(pick({ order: "title:up" })).toEqual([opening, reading, two, ten]);
    expect(pick({ order: "date:down" })).toEqual([ten, reading, opening, two]);
    expect(pick({ order: "date:up" })).toEqual([opening, reading, ten, two]);
    expect(pick({ order: "price:up" })).toEqual([two, reading, ten, opening]);
    expect(pick({ order: "price:down", limit: 2 })).toEqual([ten, reading]);
    expect(pick({ order: "gone:up" }, "not a language")).toEqual(pick({}));
  });

  it("leaves out what was not asked for", () => {
    expect(pick({ only: "date>" })).toEqual([ten, reading]);
    expect(pick({ only: "date<" })).toEqual([opening]);
    expect(pick({ only: "free" })).toEqual([opening]);
    expect(pick({ only: "place=In person" })).toEqual([ten]);
    expect(pick({ only: "tags=Maps" })).toEqual([ten, two]);
    expect(pick({ only: "gone=x" })).toHaveLength(4);
  });

  it("groups them by year, by choice or by words", () => {
    const groups = (by: string) => groupEntries(collection.entries, by, own).map(({ title, entries }) => [title, entries.length]);
    expect(groups("")).toEqual([["", 4]]);
    expect(groups("date")).toEqual([["2027", 2], ["2025", 1], ["", 1]]);
    // As the owner wrote the choices, then ones that are no longer among them.
    expect(groups("place")).toEqual([["Online", 1], ["In person", 1], ["Somewhere else", 1], ["", 1]]);
    expect(groups("city")).toEqual([["Turku", 2], ["Bergen", 1], ["", 1]]);
  });

  it("offers visitors only what is there", () => {
    expect(filterChoices(collection.entries, "tags", own)?.choices).toEqual(["Maps", "Paper"]);
    expect(filterChoices(collection.entries.slice(0, 2), "place", own)?.choices).toEqual(["Online", "In person"]);
    expect(filterChoices(collection.entries, "city", own)).toBeNull();
    expect(filterChoices(collection.entries, "gone", own)).toBeNull();
  });

  it("only offers the owner choices that work", () => {
    const menu = (question: CollectionQuestion) => collectionOptions(question, own, { tags: ["Maps", "Paper"] }).map(({ value }) => value);
    for (const order of menu("order").slice(1)) expect(pick({ order }).toString(), order).not.toBe(pick({}).toString());
    for (const only of menu("only").slice(1)) expect(pick({ only }).length, only).toBeLessThan(4);
    for (const group of menu("group").slice(1)) expect(groupEntries(collection.entries, group, own).length, group).toBeGreaterThan(1);
    for (const filter of menu("filter").slice(1)) expect(filterChoices(collection.entries, filter, own), filter).not.toBeNull();
  });
});

describe("starting points", () => {
  it("come with a page that suits their fields", () => {
    expect(new Set(STARTERS.map(({ id }) => id)).size).toBe(STARTERS.length);
    for (const { id, fields: own, section, name } of STARTERS) {
      expect(own.length, id).toBeGreaterThan(0);
      expect(own.every((field) => field.label), id).toBe(true);
      const values = (question: CollectionQuestion) => collectionOptions(question, own, {}).map(({ value }) => value);
      const props = createSection("collection", { ...section, collection: "x", heading: name }).props;
      expect(SECTIONS.collection.schema.parse(props), id).toEqual(props);
      for (const question of ["order", "only", "group", "filter"] as const) expect(values(question), `${id}: ${question}`).toContain(props[question]);
    }
  });
});
