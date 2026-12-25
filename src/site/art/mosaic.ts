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
): Tile[] {
  const tiles: Tile[] = [];
  const used = new Map<ArtPair, number>();
  shapes.forEach((shape, i) => {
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
  return tiles;
}

/** Column count that sets a name in tidy rows without splitting words needlessly. */
export function columnsForName(name: string, min = 3, max = 6): number {
  const words = wordsOf(name).map((word) => graphemes(word).length);
  if (!words.length) return min;
  let best = min;
  let bestScore = Infinity;
  for (let cols = min; cols <= max; cols++) {
    const rows = words.reduce((sum, len) => sum + Math.ceil(len / cols), 0);
    const empty = rows * cols - words.reduce((a, b) => a + b, 0);
    const splits = words.filter((len) => len > cols && len % cols === 1).length;
    const shape = Math.abs(cols / rows - 1.15);
    const score = empty * 1.1 + splits * 3 + shape * 2.2;
    if (score < bestScore) {
      bestScore = score;
      best = cols;
    }
  }
  return best;
}

/** Spell a name across the grid, one word per row (or rows), padded with shapes. */
export function composeName(
  name: string,
  { cols, minRows = 1, pairs = DEFAULT_PAIRS }: { cols: number; minRows?: number; pairs?: readonly ArtPair[] },
): { cols: number; rows: number; tiles: Tile[] } {
  const rng = createRng(name || "portfolio");
  const shapes: Pick<Tile, "path" | "text" | "letter" | "rotate">[] = [];
  for (const word of wordsOf(name)) {
    for (const char of graphemes(word)) shapes.push(letterTile(char));
    while (shapes.length % cols) shapes.push(fillerTile(rng));
  }
  while (shapes.length < cols * minRows) shapes.push(fillerTile(rng));
  return { cols, rows: shapes.length / cols, tiles: colour(shapes, cols, rng, pairs) };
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
