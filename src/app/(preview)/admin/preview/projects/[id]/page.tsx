import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { getDb } from "@/db";
import { projects } from "@/db/schema";
import { requireOwner } from "@/server/auth";
import { getListPaths, nextProject } from "@/server/content";
import { getContext } from "@/server/context";
import { renderRich } from "@/server/rich";
import { ProjectView } from "@/site/entries/project";
import { DraftFrame } from "@/site/frame/draft";

export default async function ProjectPreviewPage({ params }: PageProps<"/admin/preview/projects/[id]">) {
  await requireOwner();
  const { id } = await params;
  const db = await getDb();
  const [[project], ctx, lists] = await Promise.all([db.select().from(projects).where(eq(projects.id, id)), getContext(), getListPaths()]);
  if (!project) notFound();
  return (
    <DraftFrame ctx={ctx} live={project.status === "published"}>
      <ProjectView project={project} html={renderRich(project.body)} ctx={ctx} listHref={lists.projects} next={nextProject(ctx.catalog.projects, project.id)} />
    </DraftFrame>
  );
}
