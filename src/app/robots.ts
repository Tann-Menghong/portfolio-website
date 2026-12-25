import type { MetadataRoute } from "next";
import { getSite } from "@/server/content";
import { siteUrl } from "@/server/metadata";

export const dynamic = "force-dynamic";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const site = await getSite();
  if (!site.seo.indexable) return { rules: { userAgent: "*", disallow: "/" } };
  return { rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api/"] }, sitemap: `${siteUrl(site)}/sitemap.xml` };
}
