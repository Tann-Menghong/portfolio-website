import { z } from "zod";
import { newId } from "@/lib/id";
import { normaliseHex } from "@/lib/theme/color";

/*
 * Every schema here is forgiving on purpose. Documents are read long after they
 * were written, by code that may have moved on, so a missing or unexpected value
 * falls back to a sensible default instead of taking the page down.
 */

/** The value if it's a plain object, otherwise an empty one. */
export const asRecord = (value: unknown): Record<string, unknown> =>
  value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};

export const str = (fallback = "") => z.string().catch(fallback);
export const bool = (fallback: boolean) => z.boolean().catch(fallback);
export const num = (min: number, max: number, fallback: number) =>
  z
    .number()
    .catch(fallback)
    .transform((n) => Math.min(max, Math.max(min, n)));
export const oneOf = <const T extends readonly [string, ...string[]]>(values: T, fallback: T[number]) =>
  z.enum(values).catch(fallback as never);
/** A color as a six-digit hex code. Accepts it the way people type it. */
export const hex = (fallback: string) =>
  z
    .string()
    .catch(fallback)
    .transform((value) => normaliseHex(value) ?? fallback);
/** A calendar day like 2027-03-31, or nothing. */
export const day = () => z.string().regex(/^\d{4}-\d{2}-\d{2}$/).catch("");
export const id = () => z.string().min(1).catch(() => newId());
/** A list that drops broken entries rather than losing the good ones around them. */
export const listOf = <T extends z.ZodType>(item: T) =>
  z
    .array(z.unknown())
    .catch([])
    .transform((entries) =>
      entries.flatMap((entry) => {
        const parsed = item.safeParse(entry);
        return parsed.success ? [parsed.data as z.output<T>] : [];
      }),
    );

export const imageValue = z
  .object({
    src: z.string().min(1),
    alt: str(),
    width: z.number().positive().nullable().catch(null),
    height: z.number().positive().nullable().catch(null),
  })
  .nullable()
  .catch(null);
export type ImageValue = z.output<typeof imageValue>;

export const linkValue = z
  .object({ label: str(), href: str(), newTab: bool(false) })
  .catch({ label: "", href: "", newTab: false });
export type LinkValue = z.output<typeof linkValue>;

export const seoValue = z
  .object({ title: str(), description: str(), image: imageValue, hidden: bool(false) })
  .catch({ title: "", description: "", image: null, hidden: false });
export type SeoValue = z.output<typeof seoValue>;

export const EMPTY_SEO: SeoValue = { title: "", description: "", image: null, hidden: false };

export const TONES = ["plain", "soft", "accent", "support", "highlight", "ink"] as const;
export type Tone = (typeof TONES)[number];

/** How the top of a section meets the one before it. The shapes are drawn in src/site/edges.ts. */
export const EDGES = ["straight", "slant", "slope", "arch", "dip", "wave", "zigzag", "scallops", "blocks"] as const;
export type Edge = (typeof EDGES)[number];

export const sectionStyle = z.object({
  /** "custom" uses `color`. */
  tone: oneOf([...TONES, "custom"], "plain"),
  color: hex("#cfe0f5"),
  /** A picture behind everything, with `veil` percent of the background color over it. */
  image: imageValue,
  veil: num(0, 100, 65),
  position: oneOf(["top", "center", "bottom"], "center"),
  edge: oneOf(EDGES, "straight"),
  width: oneOf(["narrow", "normal", "wide", "full"], "normal"),
  height: oneOf(["auto", "half", "screen"], "auto"),
  top: oneOf(["none", "small", "normal", "large"], "normal"),
  bottom: oneOf(["none", "small", "normal", "large"], "normal"),
  align: oneOf(["start", "center"], "start"),
  heading: oneOf(["small", "normal", "large", "huge"], "normal"),
  show: oneOf(["all", "desktop", "mobile"], "all"),
  anchor: str(),
  className: str(),
});
export type SectionStyle = z.output<typeof sectionStyle>;

/** What the database holds. `parseSection` turns it into something renderable. */
export type RawSection = {
  id: string;
  type: string;
  hidden: boolean;
  props: Record<string, unknown>;
  style: Record<string, unknown>;
};
