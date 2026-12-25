import { fontFaces, fontStack } from "@/lib/theme/fonts";
import { PRESETS, type Preset } from "@/lib/theme/presets";
import { mainPalette } from "./art-vars";

/** Makes every preset's heading font available. Browsers only download the ones they draw. */
export const PRESET_FONT_CSS = [...new Set(PRESETS.map((preset) => fontFaces(preset.theme.headingFont)))].join("");

/** A preset at a glance: its name in its own type, on its own colors. */
export function PresetFace({ preset }: { preset: Preset }) {
  const colors = mainPalette(preset.theme);
  return (
    <span className="@container block px-2.5 pt-1.5 pb-2 text-start text-sm" style={{ background: colors.bg, color: colors.text }}>
      <span
        className="block truncate text-[length:min(0.875rem,14.5cqi)]"
        style={{ fontFamily: fontStack(preset.theme.headingFont), fontWeight: preset.theme.headingWeight }}
      >
        {preset.name}
      </span>
      <span className="mt-1.5 flex h-2.5">
        {[colors.accent, colors.support, colors.highlight, colors.text].map((color, i) => (
          <span key={i} className="flex-1" style={{ background: color }} />
        ))}
      </span>
    </span>
  );
}
