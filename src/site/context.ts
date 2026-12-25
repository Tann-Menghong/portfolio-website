import type { Catalog } from "@/lib/content/cards";
import type { Site } from "@/lib/content/site";
import type { ArtPair } from "./art/mosaic";

/**
 * Everything a section needs to draw itself. Sections never fetch, so the same
 * components render on the server for visitors and in the editor's live preview.
 */
export type RenderContext = {
  site: Site;
  catalog: Catalog;
  pairs: readonly ArtPair[];
  /** Set inside the editor: links are inert and elements say which field they came from. */
  preview?: boolean;
};

/** Connects an element to the form field behind it, so clicking it in the editor opens that field. */
export function editable(ctx: RenderContext, field: string, item?: string) {
  return ctx.preview ? { "data-field": field, ...(item ? { "data-item": item } : {}) } : {};
}
