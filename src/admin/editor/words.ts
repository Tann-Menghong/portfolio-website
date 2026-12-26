import type { Field } from "@/lib/content/fields";
import { SECTIONS, type Section } from "@/lib/content/sections";
import type { Design } from "@/lib/content/site";
import { asRecord } from "@/lib/content/values";
import { FOOTER_GROUPS, HEADER_GROUPS } from "./design-fields";
import { FOOTER, HEADER, type Place, type Target } from "./protocol";

/** Finds and changes the stored text behind words on the page. */

type Values = Record<string, unknown>;
type Page = { sections: Section[]; site: Pick<Design, "header" | "footer"> };

const partOf = (target: Target) => (target === HEADER ? "header" : target === FOOTER ? "footer" : null);

function valuesOf({ sections, site }: Page, target: Target): Values {
  const part = partOf(target);
  return asRecord(part ? site[part] : sections.find((section) => section.id === target)?.props);
}

const entries = (values: Values, field: string): Values[] => (Array.isArray(values[field]) ? (values[field] as unknown[]).map(asRecord) : []);

export function readWords(page: Page, { target, field, item, path }: Place): string | null {
  const values = valuesOf(page, target);
  let value: unknown = item ? entries(values, field).find((entry) => entry.id === item) : values;
  for (const key of path.split(".")) value = asRecord(value)[key];
  return typeof value === "string" ? value : null;
}

function setIn(values: Values, [key, ...rest]: string[], value: string): Values {
  return { ...values, [key]: rest.length ? setIn(asRecord(values[key]), rest, value) : value };
}

/** The same page with other words in one place. Everything untouched stays the same object. */
export function writeWords<P extends Page>(page: P, place: Place, value: string): P {
  const now = readWords(page, place);
  if (now === null || now === value) return page;
  const { target, field, item } = place;
  const path = place.path.split(".");
  const change = (values: Values): Values =>
    item ? { ...values, [field]: entries(values, field).map((entry) => (entry.id === item ? setIn(entry, path, value) : entry)) } : setIn(values, path, value);
  const part = partOf(target);
  return part
    ? { ...page, site: { ...page.site, [part]: change(page.site[part]) } }
    : { ...page, sections: page.sections.map((section) => (section.id === target ? ({ ...section, props: change(section.props) } as Section) : section)) };
}

/** What a text is called in the form, and whether it can have several lines. Null when it isn't plain text. */
export function describeWords({ sections }: Page, { target, field, item, path }: Place): { label: string; lines: boolean } | null {
  const section = sections.find(({ id }) => id === target);
  const groups = target === HEADER ? HEADER_GROUPS : FOOTER_GROUPS;
  const fields: readonly Field[] = section ? SECTIONS[section.type].fields : partOf(target) ? groups.flatMap((group): Field[] => group.fields) : [];
  let found = fields.find(({ name }) => name === field);
  if (item) found = found?.kind === "list" ? found.fields.find(({ name }) => name === path.split(".")[0]) : undefined;
  if (!found || !["text", "textarea", "link"].includes(found.kind)) return null;
  return { label: found.label, lines: found.kind === "textarea" };
}
