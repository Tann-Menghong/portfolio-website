import type { z } from "zod";
import { newId } from "@/lib/id";
import { stripHtml, truncate } from "@/lib/text";
import { asRecord, sectionStyle, type RawSection, type SectionStyle } from "../values";
import { ABOUT } from "./about";
import { BLOCKS } from "./blocks";
import { CONTACT } from "./contact";
import { text } from "./define";
import { MEDIA } from "./media";
import { OPENING } from "./opening";
import { PROOF } from "./proof";
import { WORK } from "./work";

/*
 * The section library. Each entry says what a section stores, which form fields
 * edit it, and what it contains when first added. To add a new kind of section:
 *   1. describe it in one of the files next to this one,
 *   2. add a component with the same key in src/site/sections/index.tsx,
 *   3. add a small drawing of it in src/admin/editor/wireframes.tsx.
 * The editor form, live preview, validation and history all follow from that.
 */

export const SECTIONS = { ...OPENING, ...WORK, ...ABOUT, ...PROOF, ...MEDIA, ...CONTACT, ...BLOCKS };

export type SectionType = keyof typeof SECTIONS;
export type SectionProps<T extends SectionType> = z.output<(typeof SECTIONS)[T]["schema"]>;
export type Section<T extends SectionType = SectionType> = {
  [K in T]: { id: string; type: K; hidden: boolean; props: SectionProps<K>; style: SectionStyle };
}[T];

export const SECTION_TYPES = Object.keys(SECTIONS) as SectionType[];

export function isSectionType(type: unknown): type is SectionType {
  return typeof type === "string" && Object.hasOwn(SECTIONS, type);
}

/** Turns stored JSON into a complete section, or null when its type no longer exists. */
export function parseSection(raw: unknown): Section | null {
  if (!raw || typeof raw !== "object") return null;
  const { id: rawId, type, hidden, props, style } = raw as Partial<RawSection>;
  if (!isSectionType(type)) return null;
  return {
    id: typeof rawId === "string" && rawId ? rawId : newId(),
    type,
    hidden: hidden === true,
    props: SECTIONS[type].schema.parse(asRecord(props)),
    style: sectionStyle.parse(asRecord(style)),
  } as Section;
}

export function parseSections(raw: unknown): Section[] {
  return Array.isArray(raw) ? raw.flatMap((entry) => parseSection(entry) ?? []) : [];
}

export function createSection<T extends SectionType>(
  type: T,
  props?: Partial<z.input<(typeof SECTIONS)[T]["schema"]>>,
  style?: Partial<SectionStyle>,
): Section<T> {
  const definition = SECTIONS[type];
  return parseSection({
    id: newId(),
    type,
    hidden: false,
    props: { ...definition.create(), ...props },
    style: { ...definition.style, ...style },
  }) as Section<T>;
}

/** A short name for a section in lists: its own words if it has any, otherwise its kind. */
export function sectionTitle(section: Section): string {
  const { heading, caption, words } = section.props as Record<string, unknown>;
  const spoken = Array.isArray(words) ? words.join(", ") : "";
  return truncate(text(heading, text(caption, text(spoken, SECTIONS[section.type].label))), 80);
}

/** The page's own opening words, for search results when nobody wrote a description. */
export function pageSummary(sections: Section[]): string {
  for (const section of sections) {
    if (section.hidden) continue;
    const { text, intro } = section.props as Record<string, unknown>;
    for (const words of [text, intro]) {
      const plain = typeof words === "string" ? stripHtml(words) : "";
      if (plain) return truncate(plain, 300);
    }
  }
  return "";
}
