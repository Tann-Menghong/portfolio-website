import { fontFaces, fontStack } from "@/lib/theme/fonts";
import { PRESETS } from "@/lib/theme/presets";
import type { Theme } from "@/lib/theme/schema";
import { mainPalette } from "./art-vars";

/** Makes the heading fonts of these looks available. Browsers only download the ones they draw. */
export const faceFonts = (themes: Theme[]) => [...new Set(themes.map((theme) => fontFaces(theme.headingFont)))].join("");

export const PRESET_FONT_CSS = faceFonts(PRESETS.map((preset) => preset.theme));

/** A look at a glance: its name in its own type, on its own colors. */
export function PresetFace({ preset: { name, theme } }: { preset: { name: string; theme: Theme } }) {
  const colors = mainPalette(theme);
  return (
    <span className="@container block px-2.5 pt-1.5 pb-2 text-start text-sm" style={{ background: colors.bg, color: colors.text }}>
      <span
        className="block truncate text-[length:min(0.875rem,14.5cqi)]"
        style={{ fontFamily: fontStack(theme.headingFont), fontWeight: theme.headingWeight, textTransform: theme.headingCase }}
      >
        {name}
      </span>
      <span className="mt-1.5 flex h-2.5">
        {[colors.accent, colors.support, colors.highlight, colors.text].map((color, i) => (
          <span key={i} className="flex-1" style={{ background: color }} />
        ))}
      </span>
    </span>
  );
}
