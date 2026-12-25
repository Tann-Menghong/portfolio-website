import { and, desc, eq, lte } from "drizzle-orm";
import { getDb } from "@/db";
import { posts } from "@/db/schema";
import { postHref } from "@/lib/content/cards";
import { getSite } from "@/server/content";
import { siteTitle, siteUrl } from "@/server/metadata";

export const dynamic = "force-dynamic";

const escapeXml = (text: string) =>
  text
    // Control characters are not allowed in XML at all, escaped or not.
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

export async function GET() {
  const site = await getSite();
  const base = siteUrl(site);
  const db = await getDb();
  const rows = await db
    .select()
    .from(posts)
    .where(and(eq(posts.status, "published"), lte(posts.publishedAt, new Date())))
    .orderBy(desc(posts.publishedAt))
    .limit(30);

  // Feed readers show posts away from the site, so addresses inside them have to be complete.
  const absolute = (html: string) => html.replace(/(src|href)="\/(?!\/)/g, `$1="${base}/`);
  const items = rows.map((post) => {
    const url = encodeURI(`${base}${postHref(post.slug)}`);
    return `<item><title>${escapeXml(post.title)}</title><link>${url}</link><guid isPermaLink="true">${url}</guid><pubDate>${post.publishedAt.toUTCString()}</pubDate>${post.tags.map((tag) => `<category>${escapeXml(tag)}</category>`).join("")}<description>${escapeXml(post.excerpt)}</description><content:encoded>${escapeXml(absolute(post.body))}</content:encoded></item>`;
  });
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>${escapeXml(siteTitle(site))}</title><link>${base}</link><description>${escapeXml(site.seo.description)}</description><language>${escapeXml(site.seo.language)}</language><atom:link href="${base}/feed.xml" rel="self" type="application/rss+xml"/>${items.join("")}</channel></rss>`;
  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8", "Cache-Control": "public, max-age=600" } });
}
