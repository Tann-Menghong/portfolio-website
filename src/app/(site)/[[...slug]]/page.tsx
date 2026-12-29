import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { coverOf, entryHref } from "@/lib/content/collections";
import { pageSummary, parseSections } from "@/lib/content/sections";
import { RESUME_PATH } from "@/lib/content/site";
import { slugFrom } from "@/lib/text";
import { around, entrySummary, renderTexts } from "@/server/collections";
import { getEntryByPath, getPageBySlug, getSite } from "@/server/content";
import { getContext } from "@/server/context";
import { describe, jsonLd, personLd, siteUrl } from "@/server/metadata";
import { movedTo } from "@/server/publish";
import { pageContent } from "@/server/views";
import { EntryView } from "@/site/entries/entry";
import { LockedPage } from "@/site/entries/locked";
import { EditShortcut } from "@/site/islands/visit";

export const revalidate = 600;
/** Nothing is built ahead of time: content lives in the database, not in the build. */
export const generateStaticParams = () => [];

type Props = { params: Promise<{ slug?: string[] }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const slug = slugFrom((await params).slug);
  const [site, page] = await Promise.all([getSite(), getPageBySlug(slug)]);
  if (!page) {
    const found = await getEntryByPath(slug);
    if (!found) return { title: site.labels.notFoundTitle };
    const { entry, collection } = found;
    return describe(site, {
      path: entryHref(collection, entry),
      title: entry.title,
      description: entrySummary(collection.fields, entry.values),
      seo: entry.seo,
      image: coverOf(collection.fields, entry.values),
    });
  }
  // What a password protects isn't quoted anywhere, and search engines have no use for the box to type it in.
  const summary = page.lock ? "" : pageSummary(parseSections(page.sections));
  return describe(site, {
    path: `/${page.slug}`,
    title: page.slug ? page.title : undefined,
    description: page.slug ? summary : site.seo.description || summary,
    seo: page.lock ? { ...page.seo, hidden: true } : page.seo,
  });
}

export default async function SitePage({ params }: Props) {
  const slug = slugFrom((await params).slug);
  const [ctx, page] = await Promise.all([getContext(), getPageBySlug(slug)]);
  if (!page) {
    const found = await getEntryByPath(slug);
    if (found) {
      const { entry, collection } = found;
      return (
        <>
          <EntryView entry={entry} collection={collection} html={renderTexts(collection.fields, entry.values)} ctx={ctx} {...await around(entry, collection, ctx)} />
          <EditShortcut href={`/admin/collections/${collection.id}/${entry.id}`} />
        </>
      );
    }
    const moved = (await movedTo(`/${slug}`)) || (`/${slug}` === RESUME_PATH && ctx.site.identity.resume);
    if (moved) redirect(moved);
    notFound();
  }

  return (
    <>
      {page.lock ? <LockedPage id={page.id} title={page.slug ? page.title : ctx.site.identity.name} ctx={ctx} /> : await pageContent(page)}
      {!page.slug && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={jsonLd({
            "@graph": [personLd(ctx.site), { "@type": "WebSite", name: ctx.site.identity.name, url: siteUrl(ctx.site) }],
          })}
        />
      )}
      <EditShortcut href={`/admin/editor/${page.id}`} />
    </>
  );
}
