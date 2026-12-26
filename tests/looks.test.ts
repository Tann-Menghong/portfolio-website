import { describe, expect, it } from "vitest";
import { contrast, fromLch, luminance, normaliseHex } from "@/lib/theme/color";
import { artPairs, tokensOn } from "@/lib/theme/css";
import { BUNDLED_FONTS } from "@/lib/theme/fonts";
import { lookFile, lookOf, MAX_LOOKS, parseLooks, readLookFile } from "@/lib/theme/looks";
import { colorsFromPicture, PAIRINGS, shuffledColors, shuffledFonts, shuffledLook, type Palettes } from "@/lib/theme/palettes";
import { PRESETS, wearing } from "@/lib/theme/presets";
import { themeSchema } from "@/lib/theme/schema";
import { createRng } from "@/site/art/random";

function checkPalettes(name: string, { light, dark }: Palettes) {
  for (const [mode, palette] of Object.entries({ light, dark })) {
    for (const color of Object.values(palette)) expect(normaliseHex(color), `${name}, ${mode}`).toBe(color);
    expect(contrast(palette.text, palette.bg), `${name}, ${mode}: text`).toBeGreaterThanOrEqual(7);
    // The accent is used as it is, not swapped for something that can be seen.
    expect(tokensOn(palette.bg, palette).accent, `${name}, ${mode}: accent`).toBe(palette.accent);
  }
  expect(luminance(light.bg), name).toBeGreaterThan(0.45);
  expect(luminance(dark.bg), name).toBeLessThan(0.05);
}

/** A picture made of stripes, each as wide as its share. */
const picture = (...stripes: [r: number, g: number, b: number, share: number][]) =>
  stripes.flatMap(([r, g, b, share]) => Array.from({ length: share }, () => [r, g, b, 255])).flat();

describe("trying your luck", () => {
  it("always gives colors that can be read and drawn with", () => {
    const random = createRng("luck");
    for (let i = 0; i < 400; i++) {
      const colors = shuffledColors(random);
      checkPalettes(`shuffle ${i}`, colors);
      expect(artPairs(themeSchema.parse(colors)).length, `shuffle ${i}`).toBeGreaterThanOrEqual(6);
    }
  });

  it("only pairs fonts that come with the site, at weights they have", () => {
    for (const [heading, body, weight] of PAIRINGS) {
      const font = BUNDLED_FONTS.find(({ name }) => name === heading);
      expect(font, heading).toBeDefined();
      expect(weight, heading).toBeGreaterThanOrEqual(font!.weights[0]);
      expect(weight, heading).toBeLessThanOrEqual(font!.weights[1]);
      expect(BUNDLED_FONTS.some(({ name }) => name === body), body).toBe(true);
    }
  });

  it("never lands on the fonts already in use", () => {
    const random = createRng("fonts");
    let theme = PRESETS[0].theme;
    for (let i = 0; i < 100; i++) {
      const next = { ...theme, ...shuffledFonts(theme, random) };
      expect(next.headingFont.name).not.toBe(theme.headingFont.name);
      theme = next;
    }
  });

  it("makes a complete, valid look", () => {
    const random = createRng("look");
    for (let i = 0; i < 50; i++) {
      const theme = { ...PRESETS[0].theme, ...shuffledLook(PRESETS[0].theme, random) };
      expect(themeSchema.parse(theme)).toEqual(theme);
    }
  });
});

describe("colors from a picture", () => {
  it("finds the striking colors, not only the common ones", () => {
    // Mostly gray sky, with a red boat and some green shore.
    const colors = colorsFromPicture(picture([190, 198, 205, 700], [60, 70, 80, 150], [214, 40, 40, 90], [40, 130, 70, 60]))!;
    checkPalettes("boat", colors);
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(colors.light.accent.slice(i, i + 2), 16));
    expect(r).toBeGreaterThan(Math.max(g, b) * 2);
    const [hr, hg] = [1, 3].map((i) => parseInt(colors.light.highlight.slice(i, i + 2), 16));
    expect(hg).toBeGreaterThan(hr);
  });

  it("never makes brown buttons out of an orange sky or a bowl of lemons", () => {
    const channels = (color: string) => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
    const sunset = colorsFromPicture(picture([247, 201, 161, 500], [141, 90, 114, 300], [63, 53, 87, 200]))!;
    checkPalettes("sunset", sunset);
    const [r, , b] = channels(sunset.light.accent);
    expect(b).toBeGreaterThan(r * 0.55);
    const lemons = colorsFromPicture(picture([245, 215, 50, 700], [240, 240, 235, 300]))!;
    checkPalettes("lemons", lemons);
    expect(lemons.light.accent).toBe(lemons.light.text);
    expect(Math.min(...channels(lemons.light.highlight).slice(0, 2))).toBeGreaterThan(190);
  });

  it("stays black and white for a black-and-white picture", () => {
    const colors = colorsFromPicture(picture([20, 20, 20, 300], [130, 130, 130, 300], [240, 240, 240, 300]))!;
    expect(contrast(colors.light.accent, colors.light.bg)).toBeGreaterThan(7);
    for (const color of Object.values(colors.light)) {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
      expect(Math.max(r, g, b) - Math.min(r, g, b)).toBeLessThanOrEqual(3);
    }
  });

  it("gives the same colors every time, and readable ones for any picture", () => {
    const random = createRng("pictures");
    for (let i = 0; i < 40; i++) {
      const pixels = Array.from({ length: 256 * 4 }, (_, p) => (p % 4 === 3 ? 255 : Math.floor(random() * 256)));
      const colors = colorsFromPicture(pixels)!;
      checkPalettes(`noise ${i}`, colors);
      expect(colorsFromPicture(pixels)).toEqual(colors);
    }
  });

  it("has nothing to go on when a picture is empty", () => {
    expect(colorsFromPicture([])).toBeNull();
    expect(colorsFromPicture([255, 0, 0, 0])).toBeNull();
  });

  it("tones a color down instead of changing its hue when a screen can’t show it", () => {
    expect(fromLch(0.5, 0, 0)).toMatch(/^#(..)\1\1$/);
    expect(normaliseHex(fromLch(0.9, 0.4, 264))).not.toBeNull();
  });
});

describe("your own looks", () => {
  const theme = { ...PRESETS[3].theme, customCss: ".hero { color: red }", modeToggle: false };
  const look = lookOf("abcd1234", "Evenings", theme);

  it("leave out what belongs to the site", () => {
    expect(look.theme).toMatchObject({ preset: "abcd1234", customCss: "", modeToggle: true, headingFont: theme.headingFont });
    const worn = wearing(look, { ...PRESETS[0].theme, customCss: "p {}", modeToggle: false });
    expect(worn).toMatchObject({ preset: "abcd1234", customCss: "p {}", modeToggle: false, headingFont: theme.headingFont });
  });

  it("survive a trip through a file", () => {
    expect(readLookFile(lookFile(look), "efgh5678")).toEqual(lookOf("efgh5678", "Evenings", theme));
  });

  it("don’t come from other files", () => {
    for (const text of ["", "hello", "null", "[]", "{}", '{"theme":{}}', '{"portfolio-look":1,"theme":{}}']) expect(readLookFile(text, "efgh5678"), text).toBeNull();
  });

  it("skip damaged ones and stop at the limit", () => {
    expect(parseLooks([look, { id: "x" }, null, "look"])).toEqual([look]);
    expect(parseLooks({})).toEqual([]);
    expect(parseLooks(Array(MAX_LOOKS + 5).fill(look))).toHaveLength(MAX_LOOKS);
  });
});
