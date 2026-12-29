import type { SectionType } from "@/lib/content/sections";

/** Small drawings of what each section looks like, for choosing one at a glance. */

type Shape = readonly [kind: "head" | "line" | "box" | "art" | "button" | "dot" | "rule", x: number, y: number, w: number, h?: number];

const lines = (x: number, y: number, ...widths: number[]): Shape[] => widths.map((w, i) => ["line", x, y + i * 6, w]);
const grid = (xs: number[], ys: number[], w: number, h: number, kind: "box" | "art" = "box"): Shape[] =>
  ys.flatMap((y) => xs.map((x) => [kind, x, y, w, h] as const));

const SHAPES: Record<SectionType, Shape[]> = {
  hero: [["head", 10, 18, 42, 8], ["head", 10, 29, 30, 8], ...lines(10, 43, 36, 28), ["button", 10, 58, 20, 8], ["art", 64, 0, 56, 76]],
  projects: [["head", 10, 9, 30], ["art", 10, 22, 58, 44], ["box", 73, 22, 37, 20], ["box", 73, 46, 37, 20]],
  posts: [["head", 10, 9, 26], ...[24, 40, 56].flatMap((y): Shape[] => [["line", 10, y, 14], ["head", 32, y, 50, 4], ["line", 32, y + 6, 70]])],
  collection: [["head", 10, 9, 30], ...[21, 37, 53].flatMap((y): Shape[] => [["rule", 10, y, 100, 1], ["art", 10, y + 3, 12, 10], ["head", 28, y + 4, 38, 4], ["line", 28, y + 10, 26], ["line", 92, y + 6.5, 18]]), ["rule", 10, 69, 100, 1]],
  about: [["head", 10, 14, 34], ...lines(10, 28, 46, 48, 42, 46, 24), ["art", 68, 12, 42, 52]],
  text: [["head", 26, 14, 40], ...lines(26, 28, 68, 66, 68, 60, 66, 34)],
  services: [["head", 10, 9, 30], ...[10, 45, 80].flatMap((x): Shape[] => [["box", x, 22, 30, 44], ["art", x + 5, 28, 8, 8], ["head", x + 5, 41, 18, 4], ...lines(x + 5, 49, 20, 16)])],
  skills: [["head", 10, 9, 24], ...grid([10, 36, 62, 88], [24, 38, 52], 22, 9)],
  levels: [["head", 10, 9, 28], ...[26, 41, 56].flatMap((y): Shape[] => [["line", 10, y, 24], ["box", 42, y, 68, 5], ["art", 42, y, y === 26 ? 60 : y === 41 ? 46 : 32, 5]])],
  timeline: [["head", 10, 9, 28], ["rule", 38, 24, 1, 44], ...[25, 41, 57].flatMap((y): Shape[] => [["line", 10, y, 18], ["dot", 38, y + 1.5, 3], ["head", 48, y, 34, 4], ["line", 48, y + 6, 56]])],
  stats: [...[10, 45, 80].flatMap((x): Shape[] => [["art", x, 26, 22, 14], ["line", x, 46, 28], ["line", x, 52, 18]])],
  testimonials: [...[10, 63].flatMap((x): Shape[] => [["box", x, 12, 47, 52], ...lines(x + 6, 20, 34, 35, 30, 20), ["dot", x + 10, 53, 4], ["head", x + 18, 51, 18, 4]])],
  logos: [["line", 44, 14, 32], ...grid([10, 36, 62, 88], [28, 48], 22, 13)],
  gallery: [["art", 10, 10, 32, 34], ["box", 10, 48, 32, 18], ["box", 45, 10, 32, 20], ["art", 45, 34, 32, 32], ["box", 80, 10, 30, 30], ["box", 80, 44, 30, 22]],
  video: [["art", 16, 10, 88, 50], ["button", 53, 28, 14, 14], ["line", 40, 65, 40]],
  faq: [["head", 10, 9, 32], ...[23, 37, 51].flatMap((y): Shape[] => [["rule", 10, y, 100, 1], ["head", 10, y + 5, 54, 4], ["line", 104, y + 5.5, 6]]), ["rule", 10, 65, 100, 1]],
  cta: [["box", 0, 14, 120, 48], ["head", 32, 25, 56, 7], ["line", 42, 37, 36], ["button", 49, 46, 22, 8]],
  contact: [["head", 10, 12, 32], ...lines(10, 26, 36, 30), ["line", 10, 46, 26], ["line", 10, 54, 22], ...grid([60], [12, 24], 50, 8), ["box", 60, 36, 50, 18], ["button", 60, 58, 20, 8]],
  form: [["head", 10, 9, 34], ...grid([10, 63], [21], 47, 9), ...[36, 44].flatMap((y): Shape[] => [["dot", 12.5, y, 2.5], ["line", 19, y - 1.5, y === 36 ? 26 : 34]]), ["dot", 65.5, 36, 2.5], ["line", 72, 34.5, 30], ["dot", 65.5, 44, 2.5], ["line", 72, 42.5, 22], ["box", 10, 51, 100, 9], ["button", 10, 64, 20, 7]],
  steps: [["rule", 10, 27, 90, 1], ...[10, 45, 80].flatMap((x): Shape[] => [["button", x, 21, 13, 13], ["head", x, 42, 22, 4], ...lines(x, 50, 28, 24, 16)])],
  pricing: [["box", 10, 14, 30, 50], ["art", 45, 10, 30, 58], ["box", 80, 14, 30, 50], ...[14, 84].flatMap((x): Shape[] => [["head", x, 20, 16], ...lines(x, 32, 20, 18, 21), ["button", x, 54, 22, 5]])],
  people: [["head", 10, 8, 28], ...[10, 45, 80].flatMap((x, i): Shape[] => [[i === 1 ? "art" : "box", x, 19, 30, 34], ["head", x, 57, 20, 4], ["line", x, 64, 14]])],
  awards: [["head", 10, 9, 34], ...[24, 37, 50].flatMap((y): Shape[] => [["rule", 10, y, 100, 1], ["line", 10, y + 6, 8], ["head", 26, y + 5, 40, 4], ["line", 78, y + 6, 26]]), ["rule", 10, 63, 100, 1]],
  picture: [["art", 0, 8, 120, 52], ["line", 10, 65, 40]],
  compare: [["box", 10, 10, 50, 50], ["art", 60, 10, 50, 50], ["rule", 59.5, 10, 1, 50], ["dot", 60, 35, 6], ["line", 10, 65, 34]],
  embed: [["head", 10, 8, 26], ["box", 10, 19, 100, 48], ["rule", 10, 38, 100, 1], ["rule", 44, 19, 1, 48], ["rule", 82, 19, 1, 48], ["dot", 62, 42, 5]],
  links: [["dot", 60, 14, 7], ["head", 46, 25, 28, 4], ...[35, 47, 59].map((y): Shape => ["box", 32, y, 56, 9]), ...[38, 50, 62].map((y): Shape => ["line", 48, y, 24])],
  columns: [...[10, 45, 80].flatMap((x, i): Shape[] => [[i === 1 ? "art" : "box", x, 12, 30, 22], ["head", x, 39, 20, 4], ...lines(x, 47, 28, 26, 18)])],
  downloads: [["head", 10, 9, 28], ...[23, 41].flatMap((y): Shape[] => [["box", 10, y, 100, 14], ["art", 13, y + 3, 8, 8], ["head", 26, y + 3, 30, 3.5], ["line", 26, y + 8.5, 44], ["button", 100, y + 5, 5, 4]])],
  marquee: [["head", 0, 32, 34, 12], ["art", 38, 33, 10, 10], ["head", 52, 32, 40, 12], ["art", 96, 33, 10, 10], ["head", 110, 32, 10, 12]],
  html: [["box", 10, 10, 100, 56], ["button", 17, 18, 16, 3], ["line", 24, 26, 40], ["line", 24, 34, 54], ["button", 24, 42, 22, 3], ["button", 17, 50, 16, 3]],
  divider: [["line", 10, 14, 60], ["line", 10, 20, 44], ...[0, 20, 40, 60, 80, 100].map((x, i): Shape => [i % 2 ? "box" : "art", x, 30, 20, 16]), ["line", 10, 56, 56], ["line", 10, 62, 66]],
};

const FILL = {
  head: "fill-dim",
  line: "fill-line-strong",
  box: "fill-line",
  art: "fill-brand opacity-70",
  button: "fill-brand",
  dot: "fill-brand",
  rule: "fill-line-strong",
};

export function Wireframe({ type }: { type: SectionType }) {
  return (
    <svg viewBox="0 0 120 76" className="block w-full bg-canvas" aria-hidden="true">
      {SHAPES[type].map(([kind, x, y, w, h], i) =>
        kind === "dot" ? (
          <circle key={i} cx={x} cy={y} r={w} className={FILL.dot} />
        ) : (
          <rect key={i} x={x} y={y} width={w} height={h ?? (kind === "head" ? 6 : 2.5)} rx={kind === "button" ? 1.5 : 0.75} className={FILL[kind]} />
        ),
      )}
    </svg>
  );
}
