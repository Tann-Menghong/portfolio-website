import "server-only";
import { createHash } from "node:crypto";
import type { Metadata } from "next";
import type { ImageValue, SeoValue } from "@/lib/content/values";
import type { Site } from "@/lib/content/site";
import { truncate } from "@/lib/text";

/** The site's public address, without a trailing slash. */
export function siteUrl(site: Site): string {
  const candidates = [
    site.seo.siteUrl,
    process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`,
  ];
  for (const candidate of candidates) {
    if (!candidate) continue;
    try {
      const url = new URL(/^https?:\/\//i.test(candidate) ? candidate : `https://${candidate}`);
      return url.origin;
    } catch {
      // Not an address; try the next one.
    }
  }
  return `http://localhost:${process.env.PORT ?? 3000}`;
}

export function siteTitle(site: Site): string {
  const { name, role } = site.identity;
  return site.seo.title || (role ? `${name}, ${role}` : name);
}

/** Changes whenever the generated artwork would, so browsers and apps fetch it again. */
function artVersion(site: Site): string {
  const { light, dark, mode } = site.theme;
  return createHash("sha1").update(JSON.stringify([site.identity.name, light, dark, mode])).digest("hex").slice(0, 8);
}

export function shareImage(site: Site, ...images: (ImageValue | undefined)[]): string {
  for (const image of images) {
    if (!image) continue;
    const upload = /^\/media\/([a-z0-9]+)\/\d+\.webp$/.exec(image.src);
    if (upload) return `/media/${upload[1]}/share.jpg`;
    if (/^https?:/.test(image.src)) return image.src;
  }
  return `/brand/share.png?v=${artVersion(site)}`;
}

export function icons(site: Site): Metadata["icons"] {
  const custom = site.seo.favicon?.src;
  if (custom) return { icon: custom, apple: custom };
  const v = artVersion(site);
  return { icon: { url: `/brand/icon.svg?v=${v}`, type: "image/svg+xml" }, apple: `/brand/icon.png?v=${v}` };
}

export function describe(
  site: Site,
  entry: {
    path: string;
    /** Leave out on the home page, where the site's own title stands alone. */
    title?: string;
    description?: string;
    seo?: SeoValue;
    image?: ImageValue;
    article?: { published: Date; modified: Date; tags: string[] };
  },
): Metadata {
  const { seo } = entry;
  const name = site.identity.name;
  const own = seo?.title || entry.title;
  const title = !own ? siteTitle(site) : own.includes(name) ? own : `${own} – ${name}`;
  const description = truncate(seo?.description || entry.description || site.seo.description, 300) || undefined;
  const image = shareImage(site, seo?.image, entry.image, site.seo.image);
  const hidden = seo?.hidden || !site.seo.indexable;
  const shared = { title: own || siteTitle(site), description };
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: entry.path, types: { "application/rss+xml": "/feed.xml" } },
    robots: hidden ? { index: false, follow: !site.seo.indexable ? false : true } : undefined,
    openGraph: {
      ...shared,
      siteName: name,
      url: entry.path,
      images: [image],
      ...(entry.article
        ? {
            type: "article" as const,
            publishedTime: entry.article.published.toISOString(),
            modifiedTime: entry.article.modified.toISOString(),
            authors: [name],
            tags: entry.article.tags,
          }
        : { type: "website" as const }),
    },
    twitter: { card: "summary_large_image", ...shared, images: [image] },
  };
}

/** Structured data for search engines. `<` is escaped so nothing can close the script tag. */
export function jsonLd(data: Record<string, unknown>): { __html: string } {
  return { __html: JSON.stringify({ "@context": "https://schema.org", ...data }).replace(/</g, "\\u003c") };
}

export function personLd(site: Site) {
  const { identity } = site;
  return {
    "@type": "Person",
    name: identity.name,
    url: siteUrl(site),
    ...(identity.role ? { jobTitle: identity.role } : {}),
    ...(identity.photo ? { image: new URL(identity.photo.src, siteUrl(site)).href } : {}),
    sameAs: identity.socials.map((s) => s.url).filter((url) => /^https?:/.test(url)),
  };
}
