import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { projectHref } from "@/lib/content/cards";
import { slugFrom, stripHtml, truncate } from "@/lib/text";
import { getListPaths, getProjectBySlug, getSite, nextProject } from "@/server/content";
import { getContext } from "@/server/context";
import { describe, jsonLd, personLd, shareImage, siteUrl } from "@/server/metadata";
import { movedTo } from "@/server/publish";
import { renderRich } from "@/server/rich";
import { ProjectView } from "@/site/entries/project";
import { EditShortcut } from "@/site/islands/visit";

export const revalidate = 600;
export const generateStaticParams = () => [];

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [site, project] = await Promise.all([getSite(), getProjectBySlug(slugFrom((await params).slug))]);
  if (!project) return { title: site.labels.notFoundTitle };
  return describe(site, {
    path: projectHref(project.slug),
    title: project.title,
    description: project.summary || truncate(stripHtml(project.body), 200),
    seo: project.seo,
    image: project.cover,
  });
}

export default async function ProjectPage({ params }: Props) {
  const slug = slugFrom((await params).slug);
  const [ctx, project, lists] = await Promise.all([getContext(), getProjectBySlug(slug), getListPaths()]);
  if (!project) {
    const moved = await movedTo(projectHref(slug));
    if (moved) redirect(moved);
    notFound();
  }
  const base = siteUrl(ctx.site);

  return (
    <>
      <ProjectView
        project={project}
        html={renderRich(project.body)}
        ctx={ctx}
        listHref={lists.projects}
        next={nextProject(ctx.catalog.projects, project.id)}
      />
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
      <EditShortcut href={`/admin/projects/${project.id}`} />
    </>
  );
}
