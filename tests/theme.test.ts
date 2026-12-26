import { describe, expect, it } from "vitest";
import { contrast, counterpart, luminance, mix, normaliseHex } from "@/lib/theme/color";
import { artPairs, ownTone, themeCss, tokensOn, toneTokens } from "@/lib/theme/css";
import { PRESETS } from "@/lib/theme/presets";
import { themeSchema, type Palette } from "@/lib/theme/schema";
import { TONES } from "@/lib/content/values";
import { createRng } from "@/site/art/random";

/** WCAG AA for body text. */
const READABLE = 4.5;

function checkTokens(name: string, t: ReturnType<typeof tokensOn>) {
  const pairs: [string, string, string][] = [
    ["text", t.text, t.bg],
    ["text on a card", t.text, t.surface],
    ["muted text", t.muted, t.bg],
    ["muted text on a card", t.muted, t.surface],
    ["links", t.link, t.bg],
    ["button text", t["on-accent"], t.accent],
  ];
  for (const [what, color, ground] of pairs) {
    expect(contrast(color, ground), `${name}: ${what} ${color} on ${ground}`).toBeGreaterThanOrEqual(READABLE);
  }
}

function checkPalette(name: string, palette: Palette) {
  for (const tone of TONES) checkTokens(`${name}, ${tone}`, toneTokens(tone, palette));
}

describe("theme colors", () => {
  it.each(PRESETS.map((preset) => [preset.name, preset.theme] as const))("%s is readable in light and dark", (name, theme) => {
    checkPalette(`${name} light`, theme.light);
    checkPalette(`${name} dark`, theme.dark);
  });

  it("stays readable whatever colors someone picks", () => {
    const rng = createRng("any palette");
    const color = () => `#${Math.floor(rng() * 0xffffff).toString(16).padStart(6, "0")}`;
    for (let i = 0; i < 400; i++) {
      checkPalette(`random ${i}`, { bg: color(), text: color(), accent: color(), support: color(), highlight: color() });
    }
  });

  it("stays readable on a color chosen for one section", () => {
    const rng = createRng("any section");
    for (const { name, theme } of PRESETS) {
      for (let i = 0; i < 60; i++) {
        const color = `#${Math.floor(rng() * 0xffffff).toString(16).padStart(6, "0")}`;
        checkTokens(`${name} on ${color}`, tokensOn(color, theme.light));
      }
      expect(ownTone("#0f4c5c", theme)).toMatchObject({ "--bg": "#0f4c5c", "--on-accent": expect.stringMatching(/^#[0-9a-f]{6}$/) });
    }
  });

  it("derives a dark version from a light palette, and the reverse", () => {
    for (const { name, theme } of PRESETS) {
      const [light, dark] = luminance(theme.light.bg) > 0.18 ? [theme.light, theme.dark] : [theme.dark, theme.light];
      expect(luminance(counterpart(light).bg), `${name} to dark`).toBeLessThan(0.1);
      expect(luminance(counterpart(dark).bg), `${name} to light`).toBeGreaterThan(0.6);
      checkPalette(`${name} derived dark`, counterpart(light));
      checkPalette(`${name} derived light`, counterpart(dark));
    }
  });

  it("always has enough color pairs to draw with", () => {
    for (const { theme } of PRESETS) expect(artPairs(theme).length).toBeGreaterThanOrEqual(6);
    const gray = { bg: "#777777", text: "#777777", accent: "#777777", support: "#777777", highlight: "#777777" };
    expect(artPairs(themeSchema.parse({ light: gray, dark: gray })).length).toBeGreaterThanOrEqual(6);
  });

  it("reads hex colors the way people type them", () => {
    expect(normaliseHex("fff")).toBe("#ffffff");
    expect(normaliseHex(" #A1B2C3 ")).toBe("#a1b2c3");
    expect(normaliseHex("red")).toBeNull();
    expect(mix("#000000", "#ffffff", 0)).toBe("#000000");
    expect(mix("#000000", "#ffffff", 1)).toBe("#ffffff");
  });
});

describe("theme CSS", () => {
  it("can’t break out of its style element", () => {
    const theme = themeSchema.parse({ headingFont: { source: "google", name: "</style><script>alert(1)</script>", url: "" } });
    expect(themeCss(theme)).not.toMatch(/<\/(style|script)/i);
  });

  it("gives a complete theme even when the stored one is damaged", () => {
    const theme = themeSchema.parse({ light: "blue", dark: { bg: 12 }, radius: 900, headingSize: "huge", art: "spirals" });
    expect(theme.light.bg).toBe("#ffffff");
    expect(theme.radius).toBe(40);
    expect(theme.headingSize).toBe(1);
    expect(theme.art).toBe("tiles");
  });
});
