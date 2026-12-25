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
