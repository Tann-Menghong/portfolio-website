import { themeSchema, type Theme } from "./schema";

/** Complete looks to start from. Everything in them stays editable afterwards. */

export type Preset = { id: string; name: string; description: string; theme: Theme };

const bundled = (name: string) => ({ source: "bundled" as const, name, url: "" });

const preset = (id: string, name: string, description: string, theme: Partial<Theme>): Preset => ({
  id,
  name,
  description,
  theme: themeSchema.parse({ ...theme, preset: id }),
});

export const PRESETS: Preset[] = [
  preset("poster", "Poster", "Crisp white, cobalt and coral. Square corners.", {}),

  preset("gallery", "Gallery", "Black, white and quiet, so images do the talking.", {
    light: { bg: "#ffffff", text: "#121212", accent: "#121212", support: "#dbdbd6", highlight: "#8b8b84" },
    dark: { bg: "#0f0f0f", text: "#f2f2ef", accent: "#f2f2ef", support: "#3d3d3a", highlight: "#a3a39c" },
    headingFont: bundled("Instrument Sans"),
    bodyFont: bundled("Instrument Sans"),
    headingWeight: 500,
    headingSize: 0.82,
    headingTracking: -0.025,
    textSize: 16,
    radius: 2,
    art: "bars",
    width: 1400,
    density: 1.15,
    motion: "fade",
  }),

  preset("night-shift", "Night shift", "Dark teal and mint for people who live in an editor.", {
    mode: "dark",
    light: { bg: "#f3f8f6", text: "#10231e", accent: "#0a6e59", support: "#bde3d7", highlight: "#dc5f3f" },
    dark: { bg: "#0c1413", text: "#e4efeb", accent: "#62d6b8", support: "#23473f", highlight: "#ffb199" },
    headingFont: bundled("Geist Mono"),
    bodyFont: bundled("Geist"),
    headingWeight: 500,
    headingSize: 0.78,
    headingTracking: -0.045,
    textSize: 16,
    radius: 10,
    card: "outline",
    art: "waves",
    texture: "dots",
  }),

  preset("journal", "Journal", "Serif headlines and plum ink, made for reading.", {
    light: { bg: "#ffffff", text: "#251c25", accent: "#7d1d4a", support: "#f1cdd8", highlight: "#3b5ba5" },
    dark: { bg: "#1c151c", text: "#f5ecf1", accent: "#f09bbd", support: "#5a2c44", highlight: "#9db6f0" },
    headingFont: bundled("Newsreader"),
    bodyFont: bundled("Hanken Grotesk"),
    headingWeight: 420,
    headingSize: 1.12,
    headingTracking: -0.03,
    textSize: 18,
    radius: 3,
    art: "arcs",
    width: 1120,
    motion: "fade",
  }),

  preset("soft-serve", "Soft serve", "Round corners, warm pastels, friendly type.", {
    light: { bg: "#fff7f2", text: "#3a2540", accent: "#c4366a", support: "#ffd2a3", highlight: "#7462dd" },
    dark: { bg: "#261a2b", text: "#fdf0f2", accent: "#ff93b2", support: "#ffcb99", highlight: "#b2a5ff" },
    headingFont: bundled("Nunito"),
    bodyFont: bundled("Figtree"),
    headingWeight: 850,
    headingSize: 0.95,
    headingTracking: -0.025,
    radius: 26,
    button: "pill",
    card: "filled",
    art: "arcs",
  }),

  preset("loud", "Loud", "Heavy black borders on yellow. Not for the shy.", {
    light: { bg: "#ffdf3d", text: "#141414", accent: "#d81e63", support: "#ffffff", highlight: "#2f4fe0" },
    dark: { bg: "#141414", text: "#fff4bd", accent: "#ff6a9f", support: "#ffdf3d", highlight: "#8fa3ff" },
    headingFont: bundled("Archivo"),
    bodyFont: bundled("Archivo"),
    headingWeight: 900,
    headingSize: 1.08,
    headingTracking: -0.045,
    headingCase: "uppercase",
    border: 3,
    card: "outline",
    art: "tiles",
  }),

  preset("evergreen", "Evergreen", "Leafy greens with a warm orange, easy on the eyes.", {
    light: { bg: "#f4f8f1", text: "#17311f", accent: "#23703a", support: "#cfe8ab", highlight: "#e8743b" },
    dark: { bg: "#0f1c14", text: "#e7f2e4", accent: "#86d18d", support: "#34563b", highlight: "#f7a873" },
    headingFont: bundled("Gabarito"),
    bodyFont: bundled("Onest"),
    headingWeight: 600,
    headingTracking: -0.02,
    radius: 16,
    card: "filled",
    art: "waves",
  }),

  preset("blueprint", "Blueprint", "Drafting-table blue with grid paper and mono type.", {
    mode: "dark",
    light: { bg: "#edf2fc", text: "#0e2a63", accent: "#1c4fd1", support: "#b4c9f7", highlight: "#e4572e" },
    dark: { bg: "#0d2f78", text: "#edf3ff", accent: "#ffffff", support: "#6e96ee", highlight: "#ffb49a" },
    headingFont: bundled("Martian Mono"),
    bodyFont: bundled("Geist"),
    headingWeight: 400,
    headingSize: 0.72,
    headingTracking: -0.06,
    textSize: 16,
    card: "outline",
    texture: "grid",
    art: "dots",
  }),

  preset("broadside", "Broadside", "Tall condensed capitals in red, like a gig poster.", {
    light: { bg: "#ffffff", text: "#1c1817", accent: "#c81f1a", support: "#f6c8b8", highlight: "#1f4c8f" },
    dark: { bg: "#1a1413", text: "#f9efea", accent: "#ff6b5c", support: "#5c2a24", highlight: "#8fb4ee" },
    headingFont: bundled("Big Shoulders"),
    bodyFont: bundled("Instrument Sans"),
    headingWeight: 800,
    headingSize: 1.4,
    headingTracking: -0.01,
    headingCase: "uppercase",
    art: "bars",
    width: 1320,
  }),

  preset("riso", "Riso", "Fluorescent pink printed over blue, with a little grain.", {
    light: { bg: "#f3f4f8", text: "#1c2b8c", accent: "#f0286f", support: "#ffd84d", highlight: "#009d9a" },
    dark: { bg: "#151b45", text: "#f1f0ff", accent: "#ff79a8", support: "#3b4ac0", highlight: "#ffd84d" },
    headingFont: bundled("Bricolage Grotesque"),
    bodyFont: bundled("DM Sans"),
    headingWeight: 780,
    headingSize: 1.06,
    headingTracking: -0.04,
    texture: "grain",
    art: "weave",
  }),

  preset("concrete", "Concrete", "Gray walls, black type and a strip of safety orange.", {
    light: { bg: "#d9dcdb", text: "#141718", accent: "#141718", support: "#b2b8b7", highlight: "#ff5a1c" },
    dark: { bg: "#1a1d1e", text: "#e9ecec", accent: "#ff7d42", support: "#454c4d", highlight: "#c3cbca" },
    headingFont: bundled("Schibsted Grotesk"),
    bodyFont: bundled("Schibsted Grotesk"),
    headingWeight: 850,
    headingSize: 1.1,
    headingTracking: -0.055,
    headingCase: "lowercase",
    textSize: 16,
    border: 2,
    card: "outline",
    art: "tiles",
    width: 1360,
  }),

  preset("velvet", "Velvet", "Deep burgundy with rose and gold, for evenings.", {
    mode: "dark",
    light: { bg: "#fcf2f4", text: "#3d0f20", accent: "#8f1d42", support: "#f3c4cc", highlight: "#b27a17" },
    dark: { bg: "#2b0a18", text: "#fae7e8", accent: "#f3bb52", support: "#6d203b", highlight: "#f291a8" },
    headingFont: bundled("Playfair Display"),
    bodyFont: bundled("Figtree"),
    headingWeight: 500,
    headingSize: 1.12,
    headingTracking: -0.02,
    radius: 4,
    button: "pill",
    art: "arcs",
    width: 1180,
    motion: "fade",
  }),

  preset("lilac", "Lilac", "Pale lilac, deep violet and a squeeze of lime.", {
    light: { bg: "#efeaff", text: "#2a1458", accent: "#5a2bd6", support: "#cdeb45", highlight: "#ff7452" },
    dark: { bg: "#1a1036", text: "#efe9ff", accent: "#cdeb45", support: "#4c34a5", highlight: "#ff9b80" },
    headingFont: bundled("Funnel Display"),
    bodyFont: bundled("Plus Jakarta Sans"),
    headingWeight: 640,
    headingSize: 1.04,
    headingTracking: -0.035,
    textSize: 16,
    radius: 22,
    button: "pill",
    card: "filled",
    art: "dots",
  }),

  preset("harbor", "Harbor", "Navy, sky and a yellow raincoat.", {
    light: { bg: "#e8f3fb", text: "#0a2742", accent: "#0c5aa8", support: "#ffd23f", highlight: "#e4513a" },
    dark: { bg: "#0a1c30", text: "#e6f1fb", accent: "#ffd23f", support: "#1f5080", highlight: "#ff8f78" },
    headingFont: bundled("Outfit"),
    bodyFont: bundled("Manrope"),
    headingWeight: 700,
    headingSize: 1.02,
    headingTracking: -0.03,
    textSize: 16,
    radius: 10,
    card: "raised",
    art: "waves",
  }),

  preset("neon", "Neon", "Black, acid lime and extra-wide letters.", {
    mode: "dark",
    light: { bg: "#f6f8ef", text: "#12140a", accent: "#12140a", support: "#c4f02f", highlight: "#7352f5" },
    dark: { bg: "#0b0c08", text: "#f2f5e5", accent: "#c4f02f", support: "#363c22", highlight: "#a78eff" },
    headingFont: bundled("Unbounded"),
    bodyFont: bundled("Geist"),
    headingWeight: 620,
    headingSize: 0.76,
    headingTracking: -0.045,
    textSize: 16,
    radius: 14,
    button: "pill",
    card: "outline",
    art: "tiles",
    width: 1360,
  }),

  preset("daylight", "Daylight", "Thin large letters, sky blue and lots of air.", {
    light: { bg: "#f6fbfe", text: "#1b3345", accent: "#0b77ad", support: "#c6e5f6", highlight: "#ef9a33" },
    dark: { bg: "#0d1b26", text: "#e6f2f9", accent: "#7dcaef", support: "#25485d", highlight: "#f5bd74" },
    headingFont: bundled("Hanken Grotesk"),
    bodyFont: bundled("Hanken Grotesk"),
    headingWeight: 280,
    headingSize: 1.24,
    headingTracking: -0.05,
    radius: 12,
    art: "waves",
    width: 1160,
    density: 1.35,
    motion: "fade",
  }),
];

export function findPreset(id: string): Preset | undefined {
  return PRESETS.find((p) => p.id === id);
}

/** Puts a look on. Custom CSS and the light/dark button are the site's own, so those stay. */
export const wearing = (look: Pick<Preset, "id" | "theme">, current: Theme): Theme => ({
  ...look.theme,
  preset: look.id,
  customCss: current.customCss,
  modeToggle: current.modeToggle,
});
