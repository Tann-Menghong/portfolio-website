/** Colour maths used to keep text readable whatever palette someone picks. */

type Rgb = [r: number, g: number, b: number];
export type Lab = [l: number, a: number, b: number];

const HEX = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i;

export function normaliseHex(input: string): string | null {
  const match = HEX.exec(input.trim());
  if (!match) return null;
  const raw = match[1].toLowerCase();
  return `#${raw.length === 3 ? [...raw].map((c) => c + c).join("") : raw}`;
}

function toRgb(hex: string): Rgb {
  const value = parseInt((normaliseHex(hex) ?? "#000000").slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function toHex(rgb: Rgb): string {
  return `#${rgb.map((c) => Math.round(Math.min(255, Math.max(0, c))).toString(16).padStart(2, "0")).join("")}`;
}

const linear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const gamma = (c: number) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);

/** Lightness and two color axes, spaced the way eyes tell colors apart. Takes red, green and blue from 0 to 255. */
export function labOf(...rgb: Rgb): Lab {
  const [r, g, b] = rgb.map((c) => linear(c / 255));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

const toLab = (hex: string) => labOf(...toRgb(hex));

function labToLinear([L, a, b]: Lab): Rgb {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

const fromLab = (lab: Lab) => toHex(labToLinear(lab).map((c) => gamma(Math.min(1, Math.max(0, c))) * 255) as Rgb);

/** How strong a color is, and its hue in degrees. */
export type Tint = { chroma: number; hue: number };

export const tintOf = ([, a, b]: Lab): Tint => ({ chroma: Math.hypot(a, b), hue: ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360 });

/** A color from its lightness (0 to 1), strength and hue. One too strong for a screen is toned down, which keeps its hue. */
export function fromLch(lightness: number, chroma: number, hue: number): string {
  const angle = (hue * Math.PI) / 180;
  for (let c = chroma; c > 0.002; c -= 0.004) {
    const lab: Lab = [lightness, c * Math.cos(angle), c * Math.sin(angle)];
    if (labToLinear(lab).every((channel) => channel >= -0.0005 && channel <= 1.0005)) return fromLab(lab);
  }
  return fromLab([lightness, 0, 0]);
}

/** Blend two colours the way eyes expect. `amount` 0 gives `a`, 1 gives `b`. */
export function mix(a: string, b: string, amount: number): string {
  const [from, to] = [toLab(a), toLab(b)];
  return fromLab(from.map((c, i) => c + (to[i] - c) * amount) as Lab);
}

export function luminance(hex: string): number {
  const [r, g, b] = toRgb(hex).map((c) => linear(c / 255));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio, from 1 (identical) to 21 (black on white). */
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** The first candidate that is readable on `ground`, or black or white if none is. */
export function readableOn(ground: string, candidates: string[], target = 4.5): string {
  const found = candidates.find((c) => contrast(c, ground) >= target);
  if (found) return found;
  return contrast("#ffffff", ground) >= contrast("#000000", ground) ? "#ffffff" : "#000000";
}

/** Nudge `color` towards `toward` until it reaches the target contrast on `ground`. */
export function ensureContrast(color: string, ground: string, toward: string, target: number): string {
  for (let step = 0; step <= 20; step++) {
    const candidate = mix(color, toward, step / 20);
    if (contrast(candidate, ground) >= target) return candidate;
  }
  return readableOn(ground, [toward], target);
}

/** The softest blend of `text` into `ground` that still reads comfortably. */
export function softened(text: string, ground: string, amount: number, target: number): string {
  for (let a = amount; a > 0; a -= 0.04) {
    const candidate = mix(text, ground, a);
    if (contrast(candidate, ground) >= target) return candidate;
  }
  return text;
}

type Colors = { bg: string; text: string; accent: string; support: string; highlight: string };

/** Works out the other mode of a palette: same character, dark page instead of light, or the reverse. */
export function counterpart(p: Colors): Colors {
  const toDark = luminance(p.bg) >= 0.18;
  const [bg, text] = toDark
    ? [mix(p.text, "#000000", 0.38), mix("#ffffff", p.bg, 0.3)]
    : [mix("#ffffff", p.text, 0.25), mix(p.bg, "#000000", 0.15)];
  // A page colour that is far from black or white would make the other mode muddy.
  const ground = toDark && luminance(bg) > 0.05 ? mix(bg, "#000000", 0.6) : bg;
  const lift = toDark ? "#ffffff" : "#000000";
  return {
    bg: ground,
    text: readableOn(ground, [text], 7),
    accent: ensureContrast(p.accent, ground, lift, 4.5),
    support: ensureContrast(p.support, ground, lift, toDark ? 2 : 1.2),
    highlight: ensureContrast(p.highlight, ground, lift, 3),
  };
}
