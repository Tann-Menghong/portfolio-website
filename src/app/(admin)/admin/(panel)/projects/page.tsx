import type { Metadata } from "next";
import { artVars } from "@/admin/art-vars";
import { ProjectList } from "@/admin/projects/project-list";
import { thumbnail } from "@/lib/images";
import { listProjects } from "@/server/admin";
import { requireOwner } from "@/server/auth";
import { getContext } from "@/server/context";
import { Pattern } from "@/site/art/art";

export const metadata: Metadata = { title: "Projects" };

export default async function ProjectsPage({ searchParams }: PageProps<"/admin/projects">) {
  await requireOwner();
  const [projects, { site, pairs }, query] = await Promise.all([listProjects(), getContext(), searchParams]);
  return (
    <div style={artVars(site.theme)}>
      <ProjectList
        startNew={"new" in query}
        projects={projects.map(({ cover, ...project }) => ({
          ...project,
          picture: cover ? (
            // eslint-disable-next-line @next/next/no-img-element -- already resized
            <img src={thumbnail(cover.src, 240)} alt="" loading="lazy" />
          ) : (
            <Pattern seed={project.title} style={site.theme.art} pairs={pairs} />
          ),
        }))}
      />
    </div>
  );
}
