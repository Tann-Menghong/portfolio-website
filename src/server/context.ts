import "server-only";
import { cache } from "react";
import { artPairs } from "@/lib/theme/css";
import type { RenderContext } from "@/site/context";
import { getCatalog, getSite } from "./content";

export const getContext = cache(async (): Promise<RenderContext> => {
  const [site, catalog] = await Promise.all([getSite(), getCatalog()]);
  return { site, catalog, pairs: artPairs(site.theme) };
});
