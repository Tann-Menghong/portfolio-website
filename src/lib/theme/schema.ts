import { z } from "zod";
import { num, oneOf, str } from "@/lib/content/values";
import { normaliseHex } from "./color";

const colour = (fallback: string) =>
  z
    .string()
    .catch(fallback)
    .transform((value) => normaliseHex(value) ?? fallback);

const palette = (p: Palette) =>
  z
    .object({
      bg: colour(p.bg),
      text: colour(p.text),
      accent: colour(p.accent),
      support: colour(p.support),
      highlight: colour(p.highlight),
    })
    .catch(p);

export type Palette = { bg: string; text: string; accent: string; support: string; highlight: string };

const fontChoice = (name: string) =>
  z
    .object({ source: oneOf(["bundled", "system", "google", "upload"], "bundled"), name: str(name), url: str() })
    .catch({ source: "bundled", name, url: "" });

const LIGHT: Palette = { bg: "#ffffff", text: "#17223b", accent: "#2b4bf2", support: "#ffb8cb", highlight: "#ff5a36" };
const DARK: Palette = { bg: "#10172a", text: "#eef1f8", accent: "#7c92ff", support: "#ffb8cb", highlight: "#ff7455" };

export const ART_STYLES = ["tiles", "weave", "arcs", "bars", "dots", "waves"] as const;
export type ArtStyle = (typeof ART_STYLES)[number];

export const themeSchema = z.object({
  preset: str("poster"),
  /** "auto" follows the visitor's device. */
  mode: oneOf(["auto", "light", "dark"], "auto"),
  modeToggle: z.boolean().catch(true),
  light: palette(LIGHT),
  dark: palette(DARK),
  headingFont: fontChoice("Host Grotesk"),
  bodyFont: fontChoice("Host Grotesk"),
  headingWeight: num(100, 900, 620),
  headingSize: num(0.6, 1.8, 1),
  headingTracking: num(-0.08, 0.12, -0.03),
  headingCase: oneOf(["none", "uppercase", "lowercase"], "none"),
  textSize: num(14, 22, 17),
  radius: num(0, 40, 0),
  button: oneOf(["match", "square", "pill"], "match"),
  border: num(0, 4, 1),
  card: oneOf(["plain", "outline", "filled", "raised"], "plain"),
  width: num(880, 1720, 1240),
  density: num(0.5, 1.8, 1),
  texture: oneOf(["none", "dots", "grid", "grain"], "none"),
  art: oneOf(ART_STYLES, "tiles"),
  motion: oneOf(["none", "fade", "rise"], "rise"),
  customCss: str(),
});

export type Theme = z.output<typeof themeSchema>;
