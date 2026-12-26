"use client";

import { ToggleGroup } from "radix-ui";
import { EDGES, type Edge } from "@/lib/content/values";
import { EDGE_SHAPES } from "@/site/edges";

/** Every shape drawn small: the page above, the section below. */
export function EdgeInput({ label, value, onChange }: { label: string; value: Edge; onChange: (edge: Edge) => void }) {
  return (
    <ToggleGroup.Root type="single" value={value} onValueChange={(next) => next && onChange(next as Edge)} aria-label={label} className="grid grid-cols-3 gap-2">
      {EDGES.map((edge) => {
        const shape = edge === "straight" ? null : EDGE_SHAPES[edge];
        const repeats = shape?.repeat ? Math.max(1, Math.round(900 / shape.width)) : 1;
        const width = (shape?.width ?? 1000) * repeats;
        return (
          <ToggleGroup.Item key={edge} value={edge} className="group text-center text-xs text-dim outline-none data-[state=on]:font-medium data-[state=on]:text-ink">
            <span className="block overflow-hidden rounded-control border bg-panel transition-colors group-hover:border-line-strong group-focus-visible:outline-2 group-focus-visible:outline-offset-1 group-focus-visible:outline-brand group-data-[state=on]:border-brand group-data-[state=on]:ring-1 group-data-[state=on]:ring-brand">
              <span className="block h-2.5" />
              <svg viewBox={`0 0 ${width} 100`} preserveAspectRatio="none" className="block h-3.5 w-full fill-line-strong group-data-[state=on]:fill-brand" aria-hidden>
                {shape ? Array.from({ length: repeats }, (_, i) => <path key={i} d={shape.path} transform={`translate(${i * shape.width})`} />) : <path d="M0 50H1000V100H0Z" />}
              </svg>
              <span className="-mt-px block h-4 bg-line-strong group-data-[state=on]:bg-brand" />
            </span>
            <span className="mt-1 block">{shape?.label ?? "Straight"}</span>
          </ToggleGroup.Item>
        );
      })}
    </ToggleGroup.Root>
  );
}
