import { z } from "zod";
import { themeSchema, type Theme } from "./schema";

/** Designs the owner has saved under a name of their own, to go back to or to use on another site. */

const lookSchema = z.object({
  id: z.string().regex(/^[a-z0-9]{4,40}$/i),
  name: z.string().trim().min(1).max(60),
  theme: themeSchema,
});
export type Look = z.output<typeof lookSchema>;

export const MAX_LOOKS = 60;

export const parseLook = (value: unknown): Look | null => lookSchema.safeParse(value).data ?? null;

/** Leaves out what is damaged and keeps the rest. */
export function parseLooks(value: unknown): Look[] {
  return Array.isArray(value) ? value.flatMap((item) => parseLook(item) ?? []).slice(0, MAX_LOOKS) : [];
}

/** Custom CSS and the light/dark button belong to the site, so a look doesn't carry them. */
export const lookOf = (id: string, name: string, theme: Theme): Look => ({
  id,
  name,
  theme: themeSchema.parse({ ...theme, preset: id, customCss: "", modeToggle: true }),
});

const FILE_MARK = "portfolio-look";

export const lookFile = ({ name, theme }: Look) => JSON.stringify({ [FILE_MARK]: 1, name, theme }, null, 2);

/** Reads a downloaded look. Null when the file is something else. */
export function readLookFile(text: string, id: string): Look | null {
  try {
    const file: unknown = JSON.parse(text);
    if (typeof file !== "object" || file === null || !(FILE_MARK in file) || !("theme" in file)) return null;
    const look = parseLook({ id, name: "name" in file ? file.name : "", theme: file.theme });
    return look && lookOf(id, look.name, look.theme);
  } catch {
    return null;
  }
}
