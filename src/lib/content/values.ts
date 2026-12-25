import { z } from "zod";
import { newId } from "@/lib/id";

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

export const sectionStyle = z.object({
  tone: oneOf(TONES, "plain"),
  top: oneOf(["none", "small", "normal", "large"], "normal"),
  bottom: oneOf(["none", "small", "normal", "large"], "normal"),
  width: oneOf(["narrow", "normal", "wide", "full"], "normal"),
  align: oneOf(["start", "center"], "start"),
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
