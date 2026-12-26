import type { Catalog } from "@/lib/content/cards";
import type { Section } from "@/lib/content/sections";
import type { Site } from "@/lib/content/site";

/*
 * The page editor and its preview are two documents: the preview is an iframe
 * wearing the site's own styles. These are the messages they exchange.
 */

/** A section's id, or one of the parts every page shares. */
export type Target = string;
export const HEADER: Target = "part:header";
export const FOOTER: Target = "part:footer";

/** One plain text on the page: in a section, the header or the footer, and perhaps in one entry of a list there. */
export type Place = {
  target: Target;
  /** The form field it belongs to, which is the list when it's part of an entry. */
  field: string;
  item?: string;
  /** Its name there. A dot reaches into a link, as in "primary.label". */
  path: string;
};

export type ToCanvas =
  | {
      type: "render";
      sections: Section[];
      /** Left out while only sections change, so typing stays quick. */
      site?: Site;
      catalog?: Catalog;
    }
  | { type: "view"; mode: "light" | "dark"; scale: number; selected: Target | null }
  | { type: "scroll"; target: Target };

export type SectionCommand = "up" | "down" | "duplicate" | "remove" | "add-before" | "add-after";

export type FromCanvas =
  | { type: "ready" }
  /** `typing` means the cursor is in the text on the page, and should stay there. */
  | { type: "select"; target: Target; field?: string; item?: string; typing?: boolean }
  /** Someone is typing on the page. Sent with every letter. */
  | { type: "words"; place: Place; value: string }
  | { type: "command"; command: SectionCommand; id: string }
  | { type: "key"; key: "save" | "undo" | "redo" };

const CHANNEL = "portfolio-editor";

export function send(to: Window, message: ToCanvas | FromCanvas): void {
  to.postMessage({ channel: CHANNEL, message }, window.location.origin);
}

/** Calls `handle` for messages from the expected window only. Returns a function that stops listening. */
export function listen<T extends ToCanvas | FromCanvas>(from: () => Window | null | undefined, handle: (message: T) => void): () => void {
  const onMessage = (event: MessageEvent) => {
    if (event.origin !== window.location.origin || event.source !== from() || event.data?.channel !== CHANNEL) return;
    handle(event.data.message as T);
  };
  window.addEventListener("message", onMessage);
  return () => window.removeEventListener("message", onMessage);
}

/** The shortcuts that should work wherever the cursor is. */
export function shortcut(event: KeyboardEvent): "save" | "undo" | "redo" | null {
  if (!(event.metaKey || event.ctrlKey) || event.altKey) return null;
  const key = event.key.toLowerCase();
  if (key === "s") return "save";
  if (key === "z") return event.shiftKey ? "redo" : "undo";
  if (key === "y") return "redo";
  return null;
}
