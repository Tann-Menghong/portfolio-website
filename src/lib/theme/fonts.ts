/*
 * Fonts ship with the site (public/fonts), so visitors never contact a third
 * party unless you choose a Google font by name.
 */

export type FontKind = "Sans" | "Display" | "Serif" | "Mono";

export type BundledFont = {
  name: string;
  slug: string;
  kind: FontKind;
  /** Lightest and heaviest weight. Equal values mean the font has a single weight. */
  weights: [min: number, max: number];
};

const font = (name: string, kind: FontKind, min: number, max: number): BundledFont => ({
  name,
  slug: name.toLowerCase().replaceAll(" ", "-"),
  kind,
  weights: [min, max],
});

export const BUNDLED_FONTS: BundledFont[] = [
  font("Host Grotesk", "Sans", 300, 800),
  font("Hanken Grotesk", "Sans", 100, 900),
  font("Instrument Sans", "Sans", 400, 700),
  font("Geist", "Sans", 100, 900),
  font("Inter", "Sans", 100, 900),
  font("Figtree", "Sans", 300, 900),
  font("DM Sans", "Sans", 100, 1000),
  font("Manrope", "Sans", 200, 800),
  font("Plus Jakarta Sans", "Sans", 200, 800),
  font("Onest", "Sans", 100, 900),
  font("Outfit", "Sans", 100, 900),
  font("Nunito", "Sans", 200, 1000),
  font("Schibsted Grotesk", "Display", 400, 900),
  font("Familjen Grotesk", "Display", 400, 700),
  font("Space Grotesk", "Display", 300, 700),
  font("Funnel Display", "Display", 300, 800),
  font("Bricolage Grotesque", "Display", 200, 800),
  font("Archivo", "Display", 100, 900),
  font("Syne", "Display", 400, 800),
  font("Gabarito", "Display", 400, 900),
  font("Big Shoulders", "Display", 100, 900),
  font("Unbounded", "Display", 200, 900),
  font("Newsreader", "Serif", 200, 800),
  font("Literata", "Serif", 200, 900),
  font("Source Serif 4", "Serif", 200, 900),
  font("Fraunces", "Serif", 100, 900),
  font("Playfair Display", "Serif", 400, 900),
  font("Lora", "Serif", 400, 700),
  font("Bitter", "Serif", 100, 900),
  font("Instrument Serif", "Serif", 400, 400),
  font("JetBrains Mono", "Mono", 100, 800),
  font("Geist Mono", "Mono", 100, 900),
  font("Martian Mono", "Mono", 100, 800),
];

export const SYSTEM_FONTS: Record<string, string> = {
  "System sans": "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
  "System serif": "Charter, 'Iowan Old Style', 'Palatino Linotype', Georgia, serif",
  "System mono": "ui-monospace, 'SF Mono', Menlo, Consolas, monospace",
};

const FALLBACK: Record<FontKind, string> = {
  Sans: SYSTEM_FONTS["System sans"],
  Display: SYSTEM_FONTS["System sans"],
  Serif: SYSTEM_FONTS["System serif"],
  Mono: SYSTEM_FONTS["System mono"],
};

const LATIN =
  "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD";
const LATIN_EXT =
  "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF";

export type FontChoice = {
  source: "bundled" | "system" | "google" | "upload";
  name: string;
  /** Address of an uploaded font file. */
  url: string;
};

export function findBundled(name: string): BundledFont | undefined {
  return BUNDLED_FONTS.find((f) => f.name === name);
}

/** Font names end up inside CSS and URLs, so only ordinary characters survive. */
const cleanName = (name: string) => name.replace(/[^\p{L}\p{N} _-]/gu, "").trim();

export function fontStack(choice: FontChoice): string {
  if (choice.source === "system") return SYSTEM_FONTS[choice.name] ?? SYSTEM_FONTS["System sans"];
  const bundled = choice.source === "bundled" ? findBundled(choice.name) : undefined;
  if (bundled) return `"${bundled.name}", ${FALLBACK[bundled.kind]}`;
  const name = cleanName(choice.name);
  return name ? `"${name}", ${FALLBACK.Sans}` : FALLBACK.Sans;
}

export function fontFaces(choice: FontChoice): string {
  if (choice.source === "upload" && choice.url) {
    const name = cleanName(choice.name);
    const url = choice.url.replace(/["'()\\\s]/g, "");
    return `@font-face{font-family:"${name}";src:url("${url}");font-weight:100 900;font-display:swap}`;
  }
  const bundled = choice.source === "bundled" ? findBundled(choice.name) : undefined;
  if (!bundled) return "";
  const [min, max] = bundled.weights;
  const weight = min === max ? `${min}` : `${min} ${max}`;
  return (
    [
      ["latin-ext", LATIN_EXT],
      ["latin", LATIN],
    ] as const
  )
    .map(
      ([subset, range]) =>
        `@font-face{font-family:"${bundled.name}";src:url("/fonts/${bundled.slug}-${subset}.woff2") format("woff2");font-weight:${weight};font-style:normal;font-display:swap;unicode-range:${range}}`,
    )
    .join("");
}

export function fontPreload(choice: FontChoice): string | null {
  const bundled = choice.source === "bundled" ? findBundled(choice.name) : undefined;
  if (bundled) return `/fonts/${bundled.slug}-latin.woff2`;
  return null;
}

/** Stylesheet address when any chosen font comes from Google Fonts. */
export function googleFontsHref(choices: FontChoice[]): string | null {
  const names = [...new Set(choices.filter((c) => c.source === "google").map((c) => cleanName(c.name)).filter(Boolean))];
  if (!names.length) return null;
  // The older endpoint skips weights a family doesn't have instead of failing.
  const families = names.map((n) => `${n.replaceAll(" ", "+")}:300,400,500,600,700,800,900`).join("|");
  return `https://fonts.googleapis.com/css?family=${families}&display=swap`;
}
