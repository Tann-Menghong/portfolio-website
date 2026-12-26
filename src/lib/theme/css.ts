import type { ArtColor, ArtPair } from "@/site/art/mosaic";
import { TONES, type Tone } from "@/lib/content/values";
import { contrast, ensureContrast, luminance, mix, readableOn, softened } from "./color";
import { fontFaces, fontStack } from "./fonts";
import type { Palette, Theme } from "./schema";

/*
 * Turns a theme into CSS custom properties. Every section sits on one of six
 * grounds ("tones"), and each ground gets its own readable set of text, line and
 * accent colours, worked out here so no combination of choices ends up illegible.
 */

const isDark = (hex: string) => luminance(hex) < 0.18;

function groundFor(tone: Tone, p: Palette): string {
  switch (tone) {
    case "plain":
      return p.bg;
    case "soft":
      return mix(p.bg, p.text, 0.05);
    case "ink":
      return isDark(p.bg) ? mix(p.bg, "#000000", 0.42) : p.text;
    default:
      return p[tone];
  }
}

/** Cards are tinted toward the text, or away from it where the text has no contrast to spare. */
function surfaceOn(bg: string, text: string): string {
  const toward = mix(bg, text, 0.055);
  if (contrast(text, toward) >= 5) return toward;
  return mix(bg, luminance(text) > luminance(bg) ? "#000000" : "#ffffff", 0.08);
}

export const toneTokens = (tone: Tone, p: Palette) => tokensOn(groundFor(tone, p), p);

/** Readable text, lines and accents for any background, picked from the palette where they fit. */
export function tokensOn(bg: string, p: Palette) {
  const text = readableOn(bg, [p.text, p.bg], 5);
  const surface = surfaceOn(bg, text);
  const accent = [p.accent, p.highlight, p.support].find((c) => contrast(c, bg) >= 3) ?? text;
  // Words sit on the page and on cards alike, so they're matched to whichever is harder to read on.
  const hardest = contrast(text, surface) < contrast(text, bg) ? surface : bg;
  return {
    bg,
    text,
    muted: softened(text, hardest, 0.36, 4.55),
    line: mix(bg, text, 0.17),
    surface,
    accent,
    "on-accent": readableOn(accent, [p.bg, p.text], 4.5),
    link: ensureContrast(accent, hardest, text, 4.55),
  };
}

/** The same tokens for a color chosen for one section. It looks the same in light and dark mode. */
export function ownTone(color: string, theme: Theme): Record<`--${string}`, string> {
  return Object.fromEntries(Object.entries(tokensOn(color, theme.light)).map(([token, value]) => [`--${token}`, value]));
}

export function artColors(p: Palette): Record<ArtColor, string> {
  // Paper stays light and ink stays dark in both modes, so pictures keep their contrast.
  const dark = isDark(p.bg);
  return {
    paper: dark ? mix(p.text, p.bg, 0.05) : mix(p.bg, p.text, 0.06),
    ink: dark ? mix(p.bg, p.text, 0.1) : p.text,
    accent: p.accent,
    support: p.support,
    highlight: p.highlight,
  };
}

function modeVariables(p: Palette): string {
  const lines = [`color-scheme:${isDark(p.bg) ? "dark" : "light"}`];
  for (const tone of TONES) {
    for (const [token, value] of Object.entries(toneTokens(tone, p))) lines.push(`--${tone}-${token}:${value}`);
  }
  for (const [role, value] of Object.entries(artColors(p))) lines.push(`--art-${role}:${value}`);
  return lines.join(";");
}

/** Colour pairs distinct enough to draw with, in both light and dark. */
export function artPairs(theme: Theme): ArtPair[] {
  const roles: ArtColor[] = ["paper", "ink", "accent", "support", "highlight"];
  const modes = [artColors(theme.light), artColors(theme.dark)];
  const worst = (a: ArtColor, b: ArtColor) => Math.min(...modes.map((m) => contrast(m[a], m[b])));
  const all = roles.flatMap((ground) =>
    roles.filter((figure) => figure !== ground).map((figure) => [ground, figure] as const),
  );
  const strong = all.filter(([a, b]) => worst(a, b) >= 2.1);
  if (strong.length >= 6) return strong;
  return [...all].sort((x, y) => worst(...y) - worst(...x)).slice(0, 8);
}

/** Attributes on <html> that switch whole-page styles on and off. */
export function themeAttributes(theme: Theme): Record<`data-${string}`, string> {
  return {
    "data-card": theme.card,
    "data-texture": theme.texture,
    "data-motion": theme.motion,
    // Thick borders are a statement, so they use the text colour instead of a hairline tint.
    "data-edge": theme.border >= 2 ? "bold" : "thin",
    ...(theme.mode === "auto" ? {} : { "data-mode": theme.mode }),
  };
}

export function themeCss(theme: Theme): string {
  const buttonRadius = { match: `${Math.min(theme.radius, 14)}px`, square: "0px", pill: "999px" }[theme.button];
  const light = modeVariables(theme.light);
  const dark = modeVariables(theme.dark);
  const css = [
    fontFaces(theme.headingFont),
    theme.bodyFont.name === theme.headingFont.name ? "" : fontFaces(theme.bodyFont),
    `:root{${[
      `--font-heading:${fontStack(theme.headingFont)}`,
      `--font-body:${fontStack(theme.bodyFont)}`,
      `--heading-weight:${theme.headingWeight}`,
      `--heading-size:${theme.headingSize}`,
      `--heading-tracking:${theme.headingTracking}em`,
      `--heading-case:${theme.headingCase}`,
      `--text-size:${theme.textSize / 16}rem`,
      `--radius:${theme.radius}px`,
      `--radius-small:${Math.min(theme.radius, 10)}px`,
      `--button-radius:${buttonRadius}`,
      `--border:${theme.border}px`,
      `--page:${theme.width}px`,
      `--density:${theme.density}`,
    ].join(";")}}`,
    `:root{${theme.mode === "dark" ? dark : light}}`,
  ];
  if (theme.mode === "auto") css.push(`@media (prefers-color-scheme:dark){:root:not([data-mode=light]){${dark}}}`);
  css.push(`:root[data-mode=dark]{${dark}}`, `:root[data-mode=light]{${light}}`);
  // This lands inside a <style> element, so nothing in it may close that element.
  return css.join("").replace(/<\//g, "<\\/");
}

/** Custom CSS sits outside every cascade layer, so it always wins over the built-in styles. */
export function customCss(theme: Theme): string {
  return theme.customCss.replace(/<\//g, "<\\/");
}
