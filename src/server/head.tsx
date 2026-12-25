import "server-only";
import { createElement, type ReactNode } from "react";
import { DomUtils, parseDocument } from "htmlparser2";

/*
 * Turns the "code for <head>" setting into real elements. React has no way to put
 * a raw string into <head>, and analytics and verification tags have to be there.
 */

const ALLOWED = new Set(["meta", "link", "script", "style", "noscript"]);
const FLAGS = new Set(["async", "defer", "nomodule"]);
const REACT_NAMES: Record<string, string> = {
  charset: "charSet",
  class: "className",
  crossorigin: "crossOrigin",
  fetchpriority: "fetchPriority",
  hreflang: "hrefLang",
  "http-equiv": "httpEquiv",
  nomodule: "noModule",
  referrerpolicy: "referrerPolicy",
};

export function headElements(html: string): ReactNode[] {
  if (!html.trim()) return [];
  return parseDocument(html).children.flatMap((node, index) => {
    if (!("name" in node) || !("attribs" in node) || !ALLOWED.has(node.name)) return [];
    const props: Record<string, unknown> = { key: index };
    for (const [name, value] of Object.entries(node.attribs)) {
      if (!name.startsWith("on")) props[REACT_NAMES[name] ?? name] = FLAGS.has(name) ? true : value;
    }
    const inner = node.name === "noscript" ? DomUtils.getInnerHTML(node) : DomUtils.textContent(node);
    if (inner) props.dangerouslySetInnerHTML = { __html: inner };
    return [createElement(node.name, props)];
  });
}
