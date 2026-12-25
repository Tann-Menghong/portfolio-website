import { artColors, artPairs } from "@/lib/theme/css";
import type { Theme } from "@/lib/theme/schema";
import { columnsForName, composeName, composeShapes, type ArtColor, type Tile } from "./mosaic";

/** The same artwork as standalone SVG files, for the favicon and share images. */

type Colors = Record<ArtColor, string>;

const escapeXml = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function drawTile(tile: Tile, colors: Colors, x: number, y: number, size: number): string {
  const scale = size / 100;
  const figure = tile.path
    ? `<path fill="${colors[tile.figure]}" fill-rule="evenodd" d="${tile.path}" transform="rotate(${tile.rotate} 50 50)"/>`
    : `<text x="50" y="54" fill="${colors[tile.figure]}" font-family="system-ui,sans-serif" font-size="58" font-weight="700" text-anchor="middle" dominant-baseline="middle">${escapeXml(tile.text ?? "")}</text>`;
  return `<g transform="translate(${x} ${y}) scale(${scale})"><rect width="100.4" height="100.4" fill="${colors[tile.ground]}"/>${figure}</g>`;
}

const paletteOf = (theme: Theme) => (theme.mode === "dark" ? theme.dark : theme.light);

/** The first letter of the owner's name, exactly as it appears on their poster. */
export function iconSvg(name: string, theme: Theme, { forRaster = false } = {}): string {
  const label = name || "Portfolio";
  const pairs = artPairs(theme);
  let [tile] = composeName(label, { cols: columnsForName(label), pairs }).tiles;
  // Letters outside the built-in alphabet need a font, which image conversion can't count on.
  if (forRaster && !tile.path) [tile] = composeShapes(label, { cols: 1, rows: 1, pairs });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${drawTile(tile, artColors(paletteOf(theme)), 0, 0, 100)}</svg>`;
}

/** 1200×630: the name poster inside a margin, so no platform's crop touches a letter. */
export function shareSvg(name: string, theme: Theme): string {
  const label = name || "Portfolio";
  const pairs = artPairs(theme);
  const palette = paletteOf(theme);
  const margin = 30;
  // Every grid here is twice as wide as it is tall, which fits 1200×630 exactly.
  const fits = [6, 8, 10, 12, 14]
    .map((cols) => ({ rowsWanted: cols / 2, longest: longestWord(label), art: composeName(label, { cols, minRows: cols / 2, pairs }) }))
    .find(({ rowsWanted, longest, art }) => longest <= art.cols && art.rows <= rowsWanted);
  const art = fits?.art ?? composeName(label, { cols: 14, minRows: 7, pairs });
  const size = (1200 - margin * 2) / art.cols;
  const tiles = art.tiles
    .slice(0, art.cols * (art.cols / 2))
    .map((tile) => (tile.path ? tile : { ...composeShapes(`${label}${tile.text}`, { cols: 1, rows: 1, pairs })[0], ground: tile.ground, figure: tile.figure }))
    .map((tile, i) => drawTile(tile, artColors(palette), margin + (i % art.cols) * size, margin + Math.floor(i / art.cols) * size, size))
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630"><rect width="1200" height="630" fill="${palette.bg}"/>${tiles}</svg>`;
}

const longestWord = (name: string) => Math.max(...name.split(/[\s\-–—/_|]+/).map((word) => word.length));
