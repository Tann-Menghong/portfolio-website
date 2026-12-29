import "server-only";
import type { Page, Project } from "@/db/schema";
import { parseSections } from "@/lib/content/sections";
import { ProjectView } from "@/site/entries/project";
import { PageSections } from "@/site/sections";
import { getListPaths, nextOf } from "./content";
import { getContext } from "./context";
import { renderRich } from "./rich";

/** What pages and projects show. Behind a lock, only an action that checked the password may send this. */

export async function pageContent(page: Page) {
  return <PageSections sections={parseSections(page.sections)} ctx={await getContext()} />;
}

export async function projectContent(project: Project) {
  const [ctx, lists] = await Promise.all([getContext(), getListPaths()]);
  return (
    <ProjectView project={project} html={renderRich(project.body)} ctx={ctx} listHref={lists.projects} next={nextOf(ctx.catalog.projects, project.id)} />
  );
}
