import type { CSSProperties } from "react";
import { artColors } from "@/lib/theme/css";
import type { Theme } from "@/lib/theme/schema";

/** The palette a theme shows by default. */
export const mainPalette = (theme: Theme) => (theme.mode === "dark" ? theme.dark : theme.light);

/** Lets the site's artwork appear in the admin in the site's own colours. */
export function artVars(theme: Theme): CSSProperties {
  return Object.fromEntries(Object.entries(artColors(mainPalette(theme))).map(([role, value]) => [`--art-${role}`, value]));
}
