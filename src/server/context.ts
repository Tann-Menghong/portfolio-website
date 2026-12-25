import "server-only";
import { cache } from "react";
import { artPairs } from "@/lib/theme/css";
import type { RenderContext } from "@/site/context";
import { getCatalog, getDraftPaths, getSite } from "./content";

export const getContext = cache(async (): Promise<RenderContext> => {
  const [stored, catalog, drafts] = await Promise.all([getSite(), getCatalog(), getDraftPaths()]);
  // Links to unpublished pages come back by themselves once the page is public again.
  const open = <T extends { links: { href: string }[] }>(part: T): T => ({
    ...part,
    links: part.links.filter(({ href }) => !drafts.has(href.replace(/[?#].*$/, ""))),
  });
  const site = drafts.size ? { ...stored, header: open(stored.header), footer: open(stored.footer) } : stored;
  return { site, catalog, pairs: artPairs(site.theme) };
});
