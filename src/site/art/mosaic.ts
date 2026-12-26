import { GLYPHS, SHAPES } from "./glyphs";
import { createRng, pick, type Rng } from "./random";

/** Art colours are roles, not values, so every picture recolours with the theme. */
export type ArtColor = "paper" | "ink" | "accent" | "support" | "highlight";
export type ArtPair = readonly [ground: ArtColor, figure: ArtColor];

export type Tile = {
  /** Path data in a 100×100 box, or null when the character needs a real font. */
  path: string | null;
  text: string | null;
  letter: boolean;
  rotate: 0 | 90 | 180 | 270;
  ground: ArtColor;
  figure: ArtColor;
};

export const DEFAULT_PAIRS: readonly ArtPair[] = [
  ["paper", "ink"],
  ["ink", "paper"],
  ["accent", "paper"],
  ["paper", "accent"],
  ["support", "ink"],
  ["ink", "support"],
  ["highlight", "paper"],
  ["support", "highlight"],
  ["support", "accent"],
  ["ink", "accent"],
];

const FILLERS = Object.keys(SHAPES);

function graphemes(text: string): string[] {
  if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
    return Array.from(new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(text), (s) => s.segment);
  }
  return Array.from(text);
}

/** "Okonkwo-Smith" sets as two words, "O'Neil" as one. */
function wordsOf(name: string): string[] {
  return name.replace(/['’.,]/g, "").replace(/&/g, "+").split(/[\s\-–—/_|]+/).filter(Boolean);
}

function letterTile(char: string): Pick<Tile, "path" | "text" | "letter" | "rotate"> {
  const plain = char.normalize("NFD").replace(/\p{M}/gu, "").toUpperCase();
  const path = GLYPHS[char.toUpperCase()] ?? (/^[A-Z0-9]$/.test(plain) ? GLYPHS[plain] : undefined);
  return { path: path ?? null, text: path ? null : char, letter: true, rotate: 0 };
}

function fillerTile(rng: Rng): Pick<Tile, "path" | "text" | "letter" | "rotate"> {
  return {
    path: SHAPES[pick(rng, FILLERS)],
    text: null,
    letter: false,
    rotate: pick(rng, [0, 90, 180, 270] as const),
  };
}

/**
 * Pick a colour pair per tile. Letters run right to the edge of their tile, so a
 * figure that matches the ground next door would bleed into it; those pairings
 * score badly, as do repeats.
 */
function colour(
  shapes: Pick<Tile, "path" | "text" | "letter" | "rotate">[],
  cols: number,
  rng: Rng,
  pairs: readonly ArtPair[],
  /** Full rows that these come after, so the two don't bleed into each other either. */
  before: Tile[] = [],
): Tile[] {
  const tiles = [...before];
  const used = new Map<ArtPair, number>();
  shapes.forEach((shape, index) => {
    const i = before.length + index;
    const neighbours = [i % cols ? tiles[i - 1] : null, i >= cols ? tiles[i - cols] : null].filter((t) => t !== null);
    let best = pairs[0];
    let bestScore = Infinity;
    for (const pair of pairs) {
      const [ground, figure] = pair;
      let score = rng() * 2.5 + (used.get(pair) ?? 0) * 1.4;
      for (const n of neighbours) {
        if (n.ground === ground) score += 10;
        if (n.ground === figure) score += 4;
        if (n.figure === ground) score += 4;
        if (n.figure === figure) score += 1;
      }
      if (score < bestScore) {
        bestScore = score;
        best = pair;
      }
    }
    used.set(best, (used.get(best) ?? 0) + 1);
    tiles.push({ ...shape, ground: best[0], figure: best[1] });
  });
  return tiles.slice(before.length);
}

/**
 * One word to a line. A name of three words or more shares a line where two of
 * them fit, with a shape in between, so "Ana de la Cruz" doesn't become a tower.
 */
function linesOf(name: string, cols: number): (string | null)[][] {
  const words = wordsOf(name).map(graphemes);
  const lines: (string | null)[][] = [];
  for (const word of words) {
    const last = lines.at(-1);
    if (last && words.length > 2 && last.length + 1 + word.length <= cols) last.push(null, ...word);
    else lines.push([...word]);
  }
  return lines;
}

/** A poster is roughly square and may break a long word. A band is wide, and keeps words whole. */
const FITS = {
  poster: { min: 3, max: 6, minRows: 1, ratio: 1.15, split: 0 },
  band: { min: 6, max: 12, minRows: 2, ratio: 4.5, split: 5 },
};

/** Column count that sets a name in tidy rows without splitting words needlessly. */
export function columnsForName(name: string, kind: keyof typeof FITS = "poster"): number {
  const { min, max, minRows, ratio, split } = FITS[kind];
  const letters = wordsOf(name).reduce((sum, word) => sum + graphemes(word).length, 0);
  let best = min;
  let bestScore = Infinity;
  for (let cols = min; letters && cols <= max; cols++) {
    const lengths = linesOf(name, cols).map((line) => line.length);
    const rows = Math.max(minRows, lengths.reduce((sum, length) => sum + Math.ceil(length / cols), 0));
    const empty = rows * cols - letters;
    const broken = lengths.filter((length) => length > cols);
    const orphans = broken.filter((length) => length % cols === 1).length;
    const score = empty * 1.1 + orphans * 3 + broken.length * split + Math.abs(cols / rows - ratio) * 2.2;
    if (score < bestScore) {
      bestScore = score;
      best = cols;
    }
  }
  return best;
}

/** Spell a name across the grid, padded with shapes. Spare rows of shapes can follow it, in a list of their own. */
export function composeName(
  name: string,
  {
    cols,
    minRows = 1,
    spareRows = 0,
    pairs = DEFAULT_PAIRS,
  }: { cols: number; minRows?: number; spareRows?: number; pairs?: readonly ArtPair[] },
): { cols: number; rows: number; tiles: Tile[]; spare: Tile[] } {
  const rng = createRng(name || "portfolio");
  const shapes: Pick<Tile, "path" | "text" | "letter" | "rotate">[] = [];
  for (const line of linesOf(name, cols)) {
    for (const char of line) shapes.push(char === null ? fillerTile(rng) : letterTile(char));
    while (shapes.length % cols) shapes.push(fillerTile(rng));
  }
  while (shapes.length < cols * minRows) shapes.push(fillerTile(rng));
  const tiles = colour(shapes, cols, rng, pairs);
  const more = Array.from({ length: spareRows * cols }, () => fillerTile(rng));
  return { cols, rows: shapes.length / cols, tiles, spare: colour(more, cols, rng, pairs, tiles) };
}

/** A purely abstract mosaic, used for covers. */
export function composeShapes(
  seed: string,
  { cols, rows, pairs = DEFAULT_PAIRS }: { cols: number; rows: number; pairs?: readonly ArtPair[] },
): Tile[] {
  const rng = createRng(seed);
  // A picture made from three shapes reads as a pattern; one made from twelve reads as noise.
  const vocabulary = Array.from({ length: 3 }, () => pick(rng, FILLERS));
  const shapes = Array.from({ length: cols * rows }, () => ({
    path: SHAPES[pick(rng, vocabulary)],
    text: null,
    letter: false,
    rotate: pick(rng, [0, 90, 180, 270] as const),
  }));
  return colour(shapes, cols, rng, pairs);
}
