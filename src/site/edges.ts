import type { Edge } from "@/lib/content/values";

/*
 * Shaped edges between sections. Each drawing is the part of a section that
 * reaches up into the one before it, 100 units high. Wide ones stretch across
 * the page; narrow ones repeat, so their corners keep their proportions.
 */

type Shape = { label: string; width: number; path: string; repeat?: true };

/** A row of squares, two high, like the site's own artwork. */
const STEPS = [1, 2, 1, 0, 1, 0, 2, 2, 1, 0, 0, 1];
const steps = `M0 100${STEPS.map((filled, i) => `V${100 - filled * 50}H${(i + 1) * 50}`).join("")}V100Z`;

export const EDGE_SHAPES: Record<Exclude<Edge, "straight">, Shape> = {
  slant: { label: "Slant", width: 1000, path: "M0 100L1000 0V100Z" },
  slope: { label: "Slope", width: 1000, path: "M0 0L1000 100H0Z" },
  arch: { label: "Arch", width: 1000, path: "M0 100Q500-100 1000 100Z" },
  dip: { label: "Dip", width: 1000, path: "M0 0Q500 200 1000 0V100H0Z" },
  wave: { label: "Wave", width: 1000, path: "M0 55C140-10 300-10 480 50S860 110 1000 35V100H0Z" },
  zigzag: { label: "Zigzag", width: 160, path: "M0 100L80 0L160 100Z", repeat: true },
  scallops: { label: "Scallops", width: 200, path: "M0 100A100 100 0 0 1 200 100Z", repeat: true },
  blocks: { label: "Blocks", width: STEPS.length * 50, path: steps, repeat: true },
};

/** Attributes and style for the element that gets the edge. The stylesheet does the rest. */
export function edgeProps(edge: Edge): { "data-cut"?: "wide" | "repeat"; style?: Record<`--${string}`, string | number> } {
  if (edge === "straight") return {};
  const { width, path, repeat } = EDGE_SHAPES[edge];
  // Solid ground below the shape overlaps the rest of the section, so no gap opens between them. Under that the
  // drawing is empty: browsers blend the last row of a repeated picture into its first, which would show as a line.
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${width} 116' preserveAspectRatio='none'><path d='${path}M0 99.5H${width}V108H0Z'/></svg>`;
  return {
    "data-cut": repeat ? "repeat" : "wide",
    style: { "--cut-shape": `url("data:image/svg+xml,${encodeURIComponent(svg)}")`, "--cut-ratio": width / 100 },
  };
}
