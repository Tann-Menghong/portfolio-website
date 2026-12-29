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

/** The words islands need for their arrow buttons. */
export const arrows = ({ site: { labels } }: RenderContext) => ({ close: labels.close, previous: labels.previous, next: labels.next });

/** The words above a list that can be filtered or searched. */
export const filterWords = ({ site: { labels } }: RenderContext) => ({ all: labels.allTags, search: labels.search, none: labels.noMatches });

/** Connects an element to the form field behind it, so clicking it in the editor opens that field. */
export function editable(ctx: RenderContext, field: string, item?: string) {
  return ctx.preview ? { "data-field": field, ...(item ? { "data-item": item } : {}) } : {};
}

/**
 * For an element that shows one plain text field and nothing else: its words can be
 * rewritten right there on the page. A dot reaches into a link, as in "primary.label".
 */
export function words(ctx: RenderContext, field: string) {
  return ctx.preview ? { "data-field": field.split(".")[0], "data-words": field } : {};
}

/** The same for one entry of a list. The entry itself has to be marked with `editable`. */
export function itemWords(ctx: RenderContext, field: string) {
  return ctx.preview ? { "data-words": field } : {};
}
