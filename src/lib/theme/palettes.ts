import { ensureContrast, fromLch, labOf, tintOf, type Lab, type Tint } from "./color";
import { BUNDLED_FONTS, type FontChoice } from "./fonts";
import { ART_STYLES, type Palette, type Theme } from "./schema";

/*
 * New colors and type to try, at random or taken from a picture. Everything here
 * only suggests: src/lib/theme/css.ts makes sure the result can be read.
 */

type Random = () => number;
export type Palettes = Record<"light" | "dark", Palette>;

/** What the page is made of: white paper, a tinted one, or a color of its own. */
type Paper = "white" | "tinted" | "bold";

type Hues = { ground: Tint; accent: Tint; support: Tint; highlight: Tint };

/** Yellow looks clean only when it is bright. Any darker, and it turns to mud. */
const isYellow = ({ hue }: Tint) => hue > 60 && hue < 128;

/** A light and a dark palette with the same character. */
export function palettesFrom({ ground, accent, support, highlight }: Hues, paper: Paper): Palettes {
  const soft = Math.min(ground.chroma, 0.2);
  const at = (lightness: number, tint: Tint, most: number) => fromLch(lightness, Math.min(tint.chroma, most), tint.hue);
  const bg = {
    white: fromLch(0.995, soft * 0.02, ground.hue),
    tinted: fromLch(0.968, soft * 0.11, ground.hue),
    // Yellow and green are strongest near white. Blue and purple have to be deeper before they look like a color.
    bold: fromLch(ground.hue > 60 && ground.hue < 200 ? 0.9 : 0.84, Math.max(soft, 0.1) * 0.8, ground.hue),
  }[paper];
  const text = fromLch(paper === "bold" ? 0.2 : 0.25, soft * 0.3, ground.hue);
  const night = fromLch(0.19, soft * 0.22, ground.hue);
  const day = fromLch(0.955, soft * 0.08, ground.hue);
  return {
    light: {
      bg,
      text,
      accent: ensureContrast(at(paper === "bold" ? 0.42 : 0.54, accent, 0.24), bg, text, 4),
      support: paper === "bold" ? "#ffffff" : at(0.88, support, 0.12),
      highlight: at(isYellow(highlight) ? 0.87 : 0.7, highlight, 0.2),
    },
    dark: {
      bg: night,
      text: day,
      accent: ensureContrast(at(0.8, accent, 0.16), night, day, 6),
      support: at(0.42, isYellow(support) ? accent : support, 0.12),
      highlight: at(isYellow(highlight) ? 0.88 : 0.78, highlight, 0.16),
    },
  };
}

const pick = <T,>(random: Random, list: readonly T[]): T => list[Math.floor(random() * list.length)];

/** Hues that stay clean as an accent. Dark yellow turns to mud, so there is none. */
const ACCENT_HUES = [12, 28, 40, 145, 162, 190, 228, 256, 272, 292, 328, 352];

/** Colors that go together, different each time. */
export function shuffledColors(random: Random = Math.random): Palettes {
  const hue = (pick(random, ACCENT_HUES) + (random() - 0.5) * 10 + 360) % 360;
  const turn = (degrees: number) => (hue + degrees + 360) % 360;
  const vivid = 0.13 + random() * 0.11;
  const ground = { hue: pick(random, [hue, hue, turn(180), turn(30), turn(-40)]), chroma: 0.12 + random() * 0.08 };
  return palettesFrom(
    {
      ground,
      accent: { hue, chroma: vivid },
      support: { hue: turn(pick(random, [0, 25, -25, 60, 120, 180])), chroma: 0.06 + random() * 0.06 },
      highlight: { hue: turn(pick(random, [150, 180, 210, 90, -90, 60])), chroma: 0.17 },
    },
    pick(random, ["white", "tinted", "tinted", "bold"] as const),
  );
}

type Pairing = [heading: string, body: string, weight: number, size: number, tracking: number, letters?: "uppercase" | "lowercase"];

/** Headings and text that suit each other, with the size and weight they look best at. */
export const PAIRINGS: Pairing[] = [
  ["Host Grotesk", "Host Grotesk", 620, 1, -0.03],
  ["Bricolage Grotesque", "DM Sans", 780, 1.06, -0.04],
  ["Fraunces", "Figtree", 600, 1.06, -0.025],
  ["Syne", "Inter", 700, 0.98, -0.03],
  ["Unbounded", "Geist", 600, 0.76, -0.045],
  ["Playfair Display", "Hanken Grotesk", 500, 1.12, -0.02],
  ["Instrument Serif", "Instrument Sans", 400, 1.28, -0.02],
  ["Big Shoulders", "Instrument Sans", 800, 1.4, -0.01, "uppercase"],
  ["Geist Mono", "Geist", 500, 0.78, -0.045],
  ["JetBrains Mono", "Manrope", 600, 0.8, -0.05],
  ["Literata", "Onest", 600, 1, -0.02],
  ["Bitter", "Nunito", 700, 0.95, -0.02],
  ["Outfit", "Outfit", 600, 1.02, -0.03],
  ["Gabarito", "Onest", 600, 1, -0.02],
  ["Nunito", "Nunito", 850, 0.95, -0.025],
  ["Archivo", "Archivo", 850, 1.05, -0.04, "uppercase"],
  ["Space Grotesk", "Inter", 600, 0.98, -0.035],
  ["Funnel Display", "Plus Jakarta Sans", 640, 1.04, -0.035],
  ["Familjen Grotesk", "Familjen Grotesk", 650, 1.05, -0.03],
  ["Newsreader", "Newsreader", 450, 1.15, -0.025],
  ["Source Serif 4", "Source Serif 4", 600, 1.02, -0.02],
  ["Schibsted Grotesk", "Lora", 800, 1, -0.04],
  ["Martian Mono", "Geist", 450, 0.72, -0.06],
  ["Hanken Grotesk", "Hanken Grotesk", 280, 1.24, -0.05],
];

type Type = Pick<Theme, "headingFont" | "bodyFont" | "headingWeight" | "headingSize" | "headingTracking" | "headingCase">;

const bundled = (name: string): FontChoice => ({ source: "bundled", name: BUNDLED_FONTS.find((font) => font.name === name)!.name, url: "" });

/** A pairing other than the one in use. */
export function shuffledFonts(current: Theme, random: Random = Math.random): Type {
  const others = PAIRINGS.filter(([heading]) => heading !== current.headingFont.name);
  const [heading, body, headingWeight, headingSize, headingTracking, headingCase = "none"] = pick(random, others);
  return { headingFont: bundled(heading), bodyFont: bundled(body), headingWeight, headingSize, headingTracking, headingCase };
}

const SHAPES: Pick<Theme, "radius" | "button" | "border" | "card" | "texture">[] = [
  { radius: 0, button: "match", border: 1, card: "plain", texture: "none" },
  { radius: 0, button: "match", border: 3, card: "outline", texture: "none" },
  { radius: 2, button: "match", border: 1, card: "outline", texture: "grid" },
  { radius: 4, button: "pill", border: 1, card: "plain", texture: "grain" },
  { radius: 8, button: "match", border: 1, card: "raised", texture: "none" },
  { radius: 12, button: "match", border: 1, card: "outline", texture: "dots" },
  { radius: 16, button: "match", border: 1, card: "filled", texture: "none" },
  { radius: 26, button: "pill", border: 1, card: "filled", texture: "none" },
];

/** A whole new look: colors, type, corners, cards and artwork. */
export function shuffledLook(current: Theme, random: Random = Math.random): Partial<Theme> {
  return {
    preset: "",
    ...shuffledColors(random),
    ...shuffledFonts(current, random),
    ...pick(random, SHAPES),
    art: pick(random, ART_STYLES.filter((style) => style !== current.art)),
  };
}

// ── From a picture ──────────────────────────────────────────────────────────

type Cluster = Tint & { share: number };

/** Groups a picture's pixels into a handful of colors, most common first. */
function mainColors(pixels: ArrayLike<number>, count = 9): Cluster[] {
  const points: Lab[] = [];
  for (let i = 0; i + 3 < pixels.length; i += 4) {
    // See-through parts have no color of their own.
    if (pixels[i + 3] < 128) continue;
    points.push(labOf(pixels[i], pixels[i + 1], pixels[i + 2]));
  }
  if (!points.length) return [];
  // Starting points spread along the sorted lightness, so the same picture always gives the same colors.
  const sorted = [...points].sort((a, b) => a[0] - b[0]);
  let centers = Array.from({ length: count }, (_, i) => sorted[Math.floor(((i + 0.5) / count) * sorted.length)]);
  let sizes: number[] = [];
  for (let round = 0; round < 10; round++) {
    const sums = centers.map(() => [0, 0, 0, 0]);
    for (const point of points) {
      let best = 0;
      let least = Infinity;
      centers.forEach((center, i) => {
        // Hue matters more here than how light something is, or shadows would take up every group.
        const distance = (point[0] - center[0]) ** 2 * 0.35 + (point[1] - center[1]) ** 2 * 6 + (point[2] - center[2]) ** 2 * 6;
        if (distance < least) [best, least] = [i, distance];
      });
      const sum = sums[best];
      sum[0] += point[0];
      sum[1] += point[1];
      sum[2] += point[2];
      sum[3] += 1;
    }
    centers = centers.map((center, i) => {
      const [l, a, b, size] = sums[i];
      return size ? [l / size, a / size, b / size] : center;
    });
    sizes = sums.map((sum) => sum[3]);
  }
  return centers
    .map((center, i) => ({ ...tintOf(center), share: sizes[i] / points.length }))
    .filter((cluster) => cluster.share > 0)
    .sort((a, b) => b.share - a.share);
}

const apart = (a: number, b: number) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b));

/** Colors for the site from a picture's pixels (red, green, blue and opacity, 0 to 255). */
export function colorsFromPicture(pixels: ArrayLike<number>): Palettes | null {
  const found = mainColors(pixels);
  if (!found.length) return null;
  const striking = (cluster: Cluster) => cluster.chroma * cluster.share ** 0.3;
  const byStrength = [...found].sort((a, b) => striking(b) - striking(a));
  const [strongest] = byStrength;
  const gray = { chroma: 0, hue: 0 };
  if (strongest.chroma < 0.035) return inkAccent(palettesFrom({ ground: gray, accent: gray, support: gray, highlight: gray }, "white"));

  // Orange and yellow turn brown when they're dark enough for a button, so they go to the artwork instead.
  const browns = (cluster: Cluster) => cluster.hue > 48 && cluster.hue < 128;
  const accent = byStrength.find((cluster) => !browns(cluster) && cluster.chroma > 0.04 && striking(cluster) > striking(strongest) * 0.25);
  const main = accent ?? strongest;
  const differs = (cluster: Cluster, other: Cluster | undefined, degrees: number) => !other || apart(cluster.hue, other.hue) > degrees;
  const colored = byStrength.filter((cluster) => cluster.chroma > 0.03);
  const highlight = accent ? colored.find((cluster) => differs(cluster, accent, 45)) : strongest;
  const support = colored.find((cluster) => cluster !== highlight && differs(cluster, main, 18) && differs(cluster, highlight, 18));
  const common = found.find((cluster) => cluster.chroma > 0.015) ?? main;
  const atLeast = ({ hue, chroma }: Tint, least: number) => ({ hue, chroma: Math.max(chroma, least) });
  const palettes = palettesFrom(
    {
      ground: atLeast(common, 0.06),
      accent: atLeast(main, 0.12),
      support: atLeast(support ?? main, 0.07),
      highlight: highlight ? atLeast(highlight, 0.13) : { hue: (main.hue + 180) % 360, chroma: 0.13 },
    },
    "tinted",
  );
  return accent ? palettes : inkAccent(palettes);
}

/** Black buttons on light pages and white ones on dark pages. */
const inkAccent = ({ light, dark }: Palettes): Palettes => ({ light: { ...light, accent: light.text }, dark: { ...dark, accent: dark.text } });
