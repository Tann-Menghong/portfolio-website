import "server-only";
import type { Field } from "@/lib/content/fields";
import { parseSections, SECTIONS, type Section } from "@/lib/content/sections";
import { cleanRich } from "./rich";

/** Runs every rich text value through the sanitiser, lists inside lists included. */
function cleanProps(fields: readonly Field[], props: Record<string, unknown>): Record<string, unknown> {
  const clean = { ...props };
  for (const field of fields) {
    const value = clean[field.name];
    if (field.kind === "rich" && typeof value === "string") clean[field.name] = cleanRich(value);
    if (field.kind === "list" && Array.isArray(value)) {
      clean[field.name] = value.map((item) => cleanProps(field.fields, item as Record<string, unknown>));
    }
  }
  return clean;
}

/** Turns whatever the editor sent into sections that are complete, valid and safe to show. */
export function cleanSections(raw: unknown): Section[] {
  const seen = new Set<string>();
  return parseSections(raw)
    .filter(({ id }) => !seen.has(id) && seen.add(id))
    .map((section) => ({
      ...section,
      props: cleanProps(SECTIONS[section.type].fields as readonly Field[], section.props as Record<string, unknown>),
    })) as Section[];
}
