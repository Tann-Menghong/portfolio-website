import { z } from "zod";
import { newId } from "@/lib/id";
import { escapeHtml, isBlankHtml, stripHtml } from "@/lib/text";
import { bool, imageValue, listOf, oneOf, seoValue, str, type ImageValue } from "./values";

/*
 * Content types of the owner's own, such as talks, books or recipes. A collection says
 * which fields its entries have, and an entry stores what was filled in by field id, so
 * fields can be renamed and moved around freely. Every entry has a name of its own.
 */

export const FIELD_KINDS = {
  text: "Short text",
  long: "Long text",
  rich: "Formatted text",
  picture: "Picture",
  pictures: "Several pictures",
  date: "Date",
  number: "Number",
  choice: "Choice from a list",
  tags: "Tags",
  rating: "Stars",
  toggle: "Yes or no",
  link: "Link",
  file: "File",
} as const;
export type FieldKind = keyof typeof FIELD_KINDS;

export const entryField = z.object({
  /** Entries keep their values under this, so it never changes. */
  id: z.string().regex(/^[\w-]{1,40}$/).catch(() => newId()),
  kind: oneOf(Object.keys(FIELD_KINDS) as [FieldKind, ...FieldKind[]], "text"),
  label: str(),
  help: str(),
  /** What there is to choose from, one per line. */
  options: str(),
  /** Around a number: a currency, a unit. */
  before: str(),
  after: str(),
  /** Makes a link stand out. */
  button: bool(false),
  /** Shown wherever entries are listed, and not only on their own page. */
  listed: bool(true),
});
export type EntryField = z.output<typeof entryField>;

export const entryFields = listOf(entryField).transform((fields) => {
  const seen = new Set<string>();
  return fields.filter((field) => !seen.has(field.id) && seen.add(field.id));
});

export const collectionDraft = z.object({
  /** For all of them: "Talks". */
  name: str().transform((name) => name.trim().slice(0, 80)),
  /** For one of them: "talk". */
  singular: str().transform((name) => name.trim().slice(0, 40) || "entry"),
  slug: str(),
  /** Whether every entry has a page of its own. */
  pages: bool(true),
  fields: entryFields,
});
export type CollectionDraft = z.output<typeof collectionDraft>;

export const labelOf = ({ label, kind }: Pick<EntryField, "label" | "kind">) => label.trim() || FIELD_KINDS[kind];
export const optionsOf = ({ options }: Pick<EntryField, "options">) => [...new Set(options.split("\n").map((line) => line.trim()).filter(Boolean))];

// ── Values ──────────────────────────────────────────────────────────────────

type Picture = NonNullable<ImageValue>;
export type Values = Record<string, unknown>;

export type ValueOf = {
  text: string;
  long: string;
  /** Formatted text as HTML, cleaned before it is stored. */
  rich: string;
  picture: ImageValue;
  pictures: Picture[];
  /** A calendar day like 2027-03-31. */
  date: string;
  number: number | null;
  choice: string;
  tags: string[];
  /** Out of five. 0 means it has none. */
  rating: number;
  toggle: boolean;
  /** Where a link leads. The name of the field is what the link says. */
  link: string;
  file: string;
};

const words = (max: number) => (raw: unknown) => (typeof raw === "string" ? raw.trim().slice(0, max) : "");
const isDay = (text: string) => z.iso.date().safeParse(text).success;

const READ: { [K in FieldKind]: (raw: unknown) => ValueOf[K] } = {
  text: words(300),
  long: words(5000),
  rich: (raw) => (typeof raw === "string" ? raw : ""),
  picture: (raw) => imageValue.parse(raw ?? null),
  pictures: (raw) => (Array.isArray(raw) ? raw.flatMap((image) => imageValue.parse(image) ?? []) : []),
  date: (raw) => (typeof raw === "string" && isDay(raw) ? raw : ""),
  number: (raw) => (typeof raw === "number" && Number.isFinite(raw) ? raw : null),
  choice: words(120),
  tags: (raw) => (Array.isArray(raw) ? [...new Set(raw.map(words(60)).filter(Boolean))] : []),
  rating: (raw) => (typeof raw === "number" ? Math.min(5, Math.max(0, Math.round(raw) || 0)) : 0),
  toggle: (raw) => raw === true,
  link: words(2000),
  file: words(2000),
};

export function readValue<K extends FieldKind>(kind: K, raw: unknown): ValueOf[K] {
  return READ[kind](raw);
}

/** A complete set of values for these fields. Whatever belongs to no field is left behind. */
export const readValues = (fields: EntryField[], raw: Values): Values =>
  Object.fromEntries(fields.map((field) => [field.id, readValue(field.kind, raw[field.id])]));

/** A field together with what an entry has in it. */
export type Filled<K extends FieldKind = FieldKind> = { [T in K]: { kind: T; field: EntryField; value: ValueOf[T] } }[K];

export function isBlank(kind: FieldKind, value: unknown): boolean {
  if (kind === "rich") return isBlankHtml(value as string);
  if (kind === "number") return value === null;
  return Array.isArray(value) ? value.length === 0 : !value;
}

/** The fields that have something in them, in the order the owner gave them. */
export const filledIn = (fields: EntryField[], values: Values): Filled[] =>
  fields.flatMap((field) => {
    const value = readValue(field.kind, values[field.id]);
    return isBlank(field.kind, value) ? [] : [{ kind: field.kind, field, value } as Filled];
  });

/** What is left of a value once its field has become another kind. Words stay words; the rest starts empty. */
export function convertValue(raw: unknown, from: FieldKind, to: FieldKind): unknown {
  if (from === to) return raw;
  if (from === "picture" && to === "pictures") return READ.picture(raw) ? [raw] : [];
  if (from === "pictures" && to === "picture") return READ.pictures(raw)[0] ?? null;
  let text = "";
  if (Array.isArray(raw)) text = raw.filter((item) => typeof item === "string").join(", ");
  else if (typeof raw === "number" && from !== "rating") text = String(raw);
  else if (typeof raw === "string") text = from === "rich" ? raw.split(/<\/(?:p|h\d|li|blockquote|pre)>/).map(stripHtml).filter(Boolean).join("\n") : raw;
  switch (to) {
    case "rich":
      return text
        .split(/\n+/)
        .filter((line) => line.trim())
        .map((line) => `<p>${escapeHtml(line.trim())}</p>`)
        .join("");
    case "tags":
      return READ.tags(text.split(/[,\n]/));
    case "number":
      return text.trim() ? READ.number(Number(text)) : null;
    default:
      return READ[to](text);
  }
}

const SAFE: { [K in FieldKind]?: FieldKind[] } = {
  text: ["choice", "date", "number", "link", "tags"],
  long: ["text", "choice", "date", "number", "link", "tags"],
  rich: ["text", "long", "choice", "date", "number", "link", "tags"],
  choice: ["text"],
  tags: ["text", "choice"],
  pictures: ["picture"],
};

/** Whether everything a field may hold is still there after `convertValue`. */
export const survives = (from: FieldKind, to: FieldKind) => from === to || Boolean(SAFE[to]?.includes(from));

// ── How values read ─────────────────────────────────────────────────────────

/** "$1,200" or "42 km". Prices with cents always show two digits after the point. */
export function numberText({ before, after }: Pick<EntryField, "before" | "after">, value: number, language: string): string {
  const cents = /\p{Sc}/u.test(before + after) && !Number.isInteger(value);
  let digits: string;
  try {
    digits = new Intl.NumberFormat(language || "en", cents ? { minimumFractionDigits: 2, maximumFractionDigits: 2 } : { maximumFractionDigits: 6 }).format(value);
  } catch {
    digits = String(value);
  }
  // A sign belongs right against its number, a word does not.
  const beside = (text: string) => (/[\p{L}\p{N}]/u.test(text) ? " " : "");
  return `${before && before + beside(before.slice(-1))}${digits}${after && (after === "%" ? "" : " ") + after}`;
}

export function dayText(day: string, language: string, dateStyle: "medium" | "long" = "medium"): string {
  try {
    // A calendar day is the same day everywhere, so it isn't shifted to anyone's time zone.
    return new Intl.DateTimeFormat(language || "en", { dateStyle, timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`));
  } catch {
    return day;
  }
}

/** One value as plain words, or nothing for pictures and files. */
export function plainText(item: Filled, language: string): string {
  switch (item.kind) {
    case "rich":
      return stripHtml(item.value);
    case "number":
      return numberText(item.field, item.value!, language);
    case "date":
      return dayText(item.value, language);
    case "tags":
      return item.value.join(", ");
    case "rating":
      return `${item.value}/5`;
    case "toggle":
      return labelOf(item.field);
    case "text":
    case "long":
    case "choice":
      return item.value;
    default:
      return "";
  }
}

// ── Entries as lists show them ──────────────────────────────────────────────

export type EntryCard = { id: string; slug: string; title: string; /** Everything but formatted text. */ values: Values };

export type CollectionCard = {
  id: string;
  slug: string;
  name: string;
  singular: string;
  pages: boolean;
  fields: EntryField[];
  /** What visitors can see, as the owner arranged it. */
  entries: EntryCard[];
};

export const entryHref = (collection: { slug: string }, entry: { slug: string }) => `/${collection.slug}/${entry.slug}`;

/** The picture that stands for an entry: the first one its fields have. */
export function coverOf(fields: EntryField[], values: Values): ImageValue {
  for (const { id, kind } of fields) {
    const image = kind === "picture" ? READ.picture(values[id]) : kind === "pictures" ? READ.pictures(values[id])[0] : null;
    if (image) return image;
  }
  return null;
}

// ── Editing ─────────────────────────────────────────────────────────────────

/** What the entry form sends back, checked again on the server. */
export const entryDraft = z.object({
  title: str().transform((title) => title.trim().slice(0, 160)),
  slug: str(),
  status: oneOf(["draft", "published"], "draft"),
  seo: seoValue,
  values: z.record(z.string(), z.unknown()).catch({}),
});
export type EntryDraft = z.output<typeof entryDraft>;

/** "Talks" is a list of talks, so one of them is a talk. A first guess the owner can change. */
export function singularOf(name: string): string {
  const word = name.trim().toLowerCase();
  if (/[^aeiou]ies$/.test(word)) return `${word.slice(0, -3)}y`;
  if (/(ch|sh|x|ss)es$/.test(word)) return word.slice(0, -2);
  if (/[^siu]s$/.test(word)) return word.slice(0, -1);
  return "entry";
}
