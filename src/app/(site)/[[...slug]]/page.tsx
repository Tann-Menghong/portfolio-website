import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { pageSummary, parseSections } from "@/lib/content/sections";
import { RESUME_PATH } from "@/lib/content/site";
import { slugFrom } from "@/lib/text";
import { getPageBySlug, getSite } from "@/server/content";
import { getContext } from "@/server/context";
import { describe, jsonLd, personLd, siteUrl } from "@/server/metadata";
import { movedTo } from "@/server/publish";
import { EditShortcut } from "@/site/islands/visit";
import { PageSections } from "@/site/sections";

export const revalidate = 600;
/** Nothing is built ahead of time: content lives in the database, not in the build. */
export const generateStaticParams = () => [];

type Props = { params: Promise<{ slug?: string[] }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const slug = slugFrom((await params).slug);
  const [site, page] = await Promise.all([getSite(), getPageBySlug(slug)]);
  if (!page) return { title: site.labels.notFoundTitle };
  const summary = pageSummary(parseSections(page.sections));
  return describe(site, {
    path: `/${page.slug}`,
    title: page.slug ? page.title : undefined,
    description: page.slug ? summary : site.seo.description || summary,
    seo: page.seo,
  });
}

export default async function SitePage({ params }: Props) {
  const slug = slugFrom((await params).slug);
  const [ctx, page] = await Promise.all([getContext(), getPageBySlug(slug)]);
  if (!page) {
    const moved = (await movedTo(`/${slug}`)) || (`/${slug}` === RESUME_PATH && ctx.site.identity.resume);
    if (moved) redirect(moved);
    notFound();
  }

  return (
    <>
      <PageSections sections={parseSections(page.sections)} ctx={ctx} />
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
