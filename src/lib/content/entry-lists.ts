import { isBlank, labelOf, optionsOf, readValue, type CollectionCard, type EntryCard, type EntryField, type FieldKind } from "./collections";
import type { Option } from "./fields";

/*
 * How a section picks and orders entries is stored as one short text each:
 *   order   ""  as arranged,  "title:up",  "<field>:up",  "<field>:down"
 *   only    ""  all of them,  "<field>=<option or tag>",  "<field>" when it's yes,
 *           "<field>>" from today on,  "<field><" before today
 * A text about a field that is gone counts as empty.
 */

export type Picking = { order: string; only: string; limit: number };

const byId = (fields: EntryField[], id: string) => fields.find((field) => field.id === id);

function matcher(only: string, fields: EntryField[], today: string): (entry: EntryCard) => boolean {
  const [, id, sign, wanted] = /^([^=<>]*)([=<>]?)([\s\S]*)$/.exec(only) ?? [];
  const field = byId(fields, id);
  if (!field) return () => true;
  const { kind } = field;
  return ({ values }) => {
    const raw = values[field.id];
    if (kind === "toggle") return readValue("toggle", raw);
    if (kind === "choice") return readValue("choice", raw) === wanted;
    if (kind === "tags") return readValue("tags", raw).includes(wanted);
    if (kind === "date" && sign) {
      const day = readValue("date", raw);
      return Boolean(day) && (sign === ">" ? day >= today : day < today);
    }
    return true;
  };
}

function compareText(language: string) {
  try {
    return new Intl.Collator(language || "en", { numeric: true, sensitivity: "base" }).compare;
  } catch {
    return new Intl.Collator("en", { numeric: true, sensitivity: "base" }).compare;
  }
}

function sorted(entries: EntryCard[], order: string, fields: EntryField[], language: string): EntryCard[] {
  const [id, way] = order.split(":");
  const compare = compareText(language);
  if (id === "title") return [...entries].sort((a, b) => compare(a.title, b.title));
  const field = byId(fields, id);
  if (!field) return entries;
  const { kind } = field;
  const turn = way === "down" ? -1 : 1;
  return entries
    .map((entry) => {
      const value = readValue(kind, entry.values[field.id]);
      return { entry, key: !isBlank(kind, value) && (typeof value === "string" || typeof value === "number") ? value : null };
    })
    .sort(({ key: a }, { key: b }) => {
      // Entries that leave this empty come last, whichever way round the list is.
      if (a === null || b === null) return Number(a === null) - Number(b === null);
      return (typeof a === "number" && typeof b === "number" ? a - b : compare(String(a), String(b))) * turn;
    })
    .map(({ entry }) => entry);
}

export function chooseEntries({ order, only, limit }: Picking, { fields, entries }: CollectionCard, { today, language }: { today: string; language: string }): EntryCard[] {
  const list = sorted(entries.filter(matcher(only, fields, today)), order, fields, language);
  return limit ? list.slice(0, limit) : list;
}

/** Entries under headings: by year for a date, by option for a choice, and otherwise by what the field says. */
export function groupEntries(entries: EntryCard[], fieldId: string, fields: EntryField[]): { title: string; entries: EntryCard[] }[] {
  const field = byId(fields, fieldId);
  if (!field) return [{ title: "", entries }];
  const groups = new Map<string, EntryCard[]>();
  // Options keep the order the owner wrote them in; anything else follows the entries.
  if (field.kind === "choice") for (const option of optionsOf(field)) groups.set(option, []);
  for (const entry of entries) {
    const value = String(readValue(field.kind, entry.values[field.id]) ?? "");
    const title = field.kind === "date" ? value.slice(0, 4) : value;
    groups.set(title, [...(groups.get(title) ?? []), entry]);
  }
  const rest = groups.get("");
  groups.delete("");
  return [...groups, ...(rest ? [["", rest] as const] : [])].flatMap(([title, entries]) => (entries.length ? [{ title, entries }] : []));
}

/** What visitors can narrow a list down by, given what is in it. */
export function filterChoices(entries: EntryCard[], fieldId: string, fields: EntryField[]): { of: (entry: EntryCard) => string[]; choices: string[] } | null {
  const field = byId(fields, fieldId);
  if (!field || (field.kind !== "choice" && field.kind !== "tags")) return null;
  const of = ({ values }: EntryCard) => (field.kind === "tags" ? readValue("tags", values[field.id]) : [readValue("choice", values[field.id])].filter(Boolean));
  const counts = new Map<string, number>();
  for (const entry of entries) for (const value of of(entry)) counts.set(value, (counts.get(value) ?? 0) + 1);
  const written = field.kind === "choice" ? optionsOf(field) : [];
  const place = (value: string) => (written.includes(value) ? written.indexOf(value) : written.length);
  const choices = [...counts].sort(([a, x], [b, y]) => place(a) - place(b) || y - x || a.localeCompare(b)).map(([value]) => value);
  return { of, choices };
}

// ── Menus for the section's form ────────────────────────────────────────────

export type CollectionQuestion = "order" | "only" | "group" | "filter";

const WAYS: { [K in FieldKind]?: [way: "up" | "down", label: string][] } = {
  text: [["up", "A to Z"]],
  date: [["down", "newest first"], ["up", "oldest first"]],
  number: [["up", "lowest first"], ["down", "highest first"]],
  rating: [["down", "best first"]],
};

/** The choices a section's form offers, worked out from the fields of the chosen collection. */
export function collectionOptions(question: CollectionQuestion, fields: EntryField[], tags: Record<string, string[]>): Option[] {
  const each = (make: (field: EntryField, name: string) => Option[]) => fields.flatMap((field) => make(field, labelOf(field)));
  switch (question) {
    case "order":
      return [
        { value: "", label: "As you arranged them" },
        { value: "title:up", label: "Name, A to Z" },
        ...each(({ id, kind }, name) => (WAYS[kind] ?? []).map(([way, label]) => ({ value: `${id}:${way}`, label: `${name}, ${label}` }))),
      ];
    case "only":
      return [
        { value: "", label: "All of them" },
        ...each((field, name) => {
          const { id, kind } = field;
          if (kind === "toggle") return [{ value: id, label: `${name}: yes` }];
          if (kind === "date") {
            return [
              { value: `${id}>`, label: `${name}: today or later` },
              { value: `${id}<`, label: `${name}: before today` },
            ];
          }
          const names = kind === "choice" ? optionsOf(field) : kind === "tags" ? (tags[id] ?? []) : [];
          return names.map((option) => ({ value: `${id}=${option}`, label: `${name}: ${option}` }));
        }),
      ];
    case "group":
      return [
        { value: "", label: "No groups" },
        ...each(({ id, kind }, name) =>
          kind === "date" ? [{ value: id, label: `By year of ${name}` }] : kind === "choice" || kind === "text" ? [{ value: id, label: `By ${name}` }] : [],
        ),
      ];
    case "filter":
      return [{ value: "", label: "No" }, ...each(({ id, kind }, name) => (kind === "choice" || kind === "tags" ? [{ value: id, label: `By ${name}` }] : []))];
  }
}
