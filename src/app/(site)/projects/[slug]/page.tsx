import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { projectHref } from "@/lib/content/cards";
import { slugFrom, stripHtml, truncate } from "@/lib/text";
import { getListPaths, getProjectBySlug, getSite } from "@/server/content";
import { getContext } from "@/server/context";
import { describe, jsonLd, personLd, shareImage, siteUrl } from "@/server/metadata";
import { movedTo } from "@/server/publish";
import { projectContent } from "@/server/views";
import { LockedProject } from "@/site/entries/locked";
import { EditShortcut } from "@/site/islands/visit";

export const revalidate = 600;
export const generateStaticParams = () => [];

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [site, project] = await Promise.all([getSite(), getProjectBySlug(slugFrom((await params).slug))]);
  if (!project) return { title: site.labels.notFoundTitle };
  // The story behind a password isn't quoted here, and search engines have no use for the box to type it in.
  const { summary, body, lock } = project;
  return describe(site, {
    path: projectHref(project.slug),
    title: project.title,
    description: summary || (lock ? "" : truncate(stripHtml(body), 200)),
    seo: lock ? { ...project.seo, hidden: true } : project.seo,
    image: project.cover,
  });
}

export default async function ProjectPage({ params }: Props) {
  const slug = slugFrom((await params).slug);
  const [ctx, project] = await Promise.all([getContext(), getProjectBySlug(slug)]);
  if (!project) {
    const moved = await movedTo(projectHref(slug));
    if (moved) redirect(moved);
    notFound();
  }
  const edit = <EditShortcut href={`/admin/projects/${project.id}`} />;
  if (project.lock) {
    // What lists show of it anyway, and nothing else.
    const card = ctx.catalog.projects.find(({ id }) => id === project.id);
    if (!card) notFound();
    return (
      <>
        <LockedProject project={card} ctx={ctx} listHref={(await getListPaths()).projects} />
        {edit}
      </>
    );
  }
  const base = siteUrl(ctx.site);

  return (
    <>
      {await projectContent(project)}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLd({
          "@type": "CreativeWork",
          name: project.title,
          description: project.summary || undefined,
          url: `${base}${projectHref(project.slug)}`,
          image: new URL(shareImage(ctx.site, project.seo.image, project.cover, ctx.site.seo.image), base).href,
          keywords: project.tags.join(", ") || undefined,
          creator: personLd(ctx.site),
        })}
      />
      {edit}
    </>
  );
}
