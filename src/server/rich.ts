import "server-only";
import sanitizeHtml from "sanitize-html";
import { createLowlight, common } from "lowlight";
import { srcSet } from "@/lib/images";

/** Embeds allowed inside posts and project pages. */
const EMBED_HOSTS = ["www.youtube-nocookie.com", "www.youtube.com", "player.vimeo.com"];

/** Cleans editor output before it is stored. Pasted pages can carry anything. */
export function cleanRich(html: string): string {
  return sanitizeHtml(html, {
    allowedTags: [
      "p", "br", "h2", "h3", "h4", "strong", "b", "em", "i", "u", "s", "a", "ul", "ol", "li",
      "blockquote", "pre", "code", "hr", "img", "iframe", "div",
    ],
    allowedAttributes: {
      a: ["href", "target", "rel"],
      img: ["src", "alt", "width", "height"],
      iframe: ["src", "width", "height", "allow", "allowfullscreen"],
      div: ["data-youtube-video"],
      ol: ["start"],
      code: [{ name: "class", multiple: false, values: Object.keys(common).map((name) => `language-${name}`) }],
    },
    allowedSchemes: ["http", "https", "mailto", "tel"],
    allowedSchemesByTag: { img: ["http", "https"], iframe: ["https"] },
    allowProtocolRelative: false,
    allowedIframeHostnames: EMBED_HOSTS,
    exclusiveFilter: (frame) => frame.tag === "iframe" && !frame.attribs.src,
    transformTags: {
      a: (tagName, attribs) => ({
        tagName,
        attribs: {
          ...(attribs.href ? { href: attribs.href } : {}),
          ...(attribs.target === "_blank" ? { target: "_blank", rel: "noopener" } : {}),
        },
      }),
    },
  }).trim();
}

const lowlight = createLowlight(common);

type HastNode = { type: string; value?: string; properties?: { className?: string[] }; children?: HastNode[] };

const escapeHtml = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const unescapeHtml = (text: string) =>
  text
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&amp;/g, "&");

function toHtml(nodes: HastNode[]): string {
  return nodes
    .map((node) =>
      node.type === "text"
        ? escapeHtml(node.value ?? "")
        : `<span class="${(node.properties?.className ?? []).join(" ")}">${toHtml(node.children ?? [])}</span>`,
    )
    .join("");
}

/** Prepares stored text for the public page: highlighted code, responsive images, titled embeds. */
export function renderRich(html: string): string {
  return html
    .replace(/<pre><code(?: class="language-([\w-]+)")?>([\s\S]*?)<\/code><\/pre>/g, (_, language, code) => {
      const source = unescapeHtml(code);
      const tree = language && lowlight.registered(language) ? lowlight.highlight(language, source) : null;
      const body = tree ? toHtml(tree.children as HastNode[]) : escapeHtml(source);
      return `<pre tabindex="0"><code>${body}</code></pre>`;
    })
    .replace(/<img ([^>]*?)\s*\/?>/g, (_, attributes: string) => {
      const src = /src="([^"]+)"/.exec(attributes)?.[1] ?? "";
      const set = srcSet(src);
      const sizes = set ? ` srcset="${set}" sizes="(min-width: 800px) 760px, 100vw"` : "";
      return `<img ${attributes}${sizes} loading="lazy" decoding="async">`;
    })
    .replace(/<iframe /g, '<iframe loading="lazy" title="Embedded video" ');
}
