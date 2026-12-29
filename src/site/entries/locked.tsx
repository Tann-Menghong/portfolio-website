import type { ReactNode } from "react";
import type { ProjectCard } from "@/lib/content/cards";
import type { RenderContext } from "../context";
import { Locked } from "../islands/locked";
import { BackLink, EntryCover } from "./project";

const Head = ({ title, children }: { title: string; children?: ReactNode }) => (
  <header className="entry-head">
    <h1 className="display">{title}</h1>
    {children}
  </header>
);

/*
 * All that anyone sees of a page or project until they know its password. These are only
 * ever given what they show, so nothing else can slip out with them.
 */

export function LockedPage({ id, title, ctx }: { id: string; title: string; ctx: RenderContext }) {
  return <Locked key={id} kind="page" id={id} labels={ctx.site.labels} before={<Head title={title} />} />;
}

/** A project also shows what lists already say about it. */
export function LockedProject({ project, ctx, listHref }: { project: ProjectCard; ctx: RenderContext; listHref: string | null }) {
  const { id, title, summary, cover } = project;
  const { labels } = ctx.site;
  return (
    <Locked
      key={id}
      kind="project"
      id={id}
      labels={labels}
      before={
        <>
          <BackLink href={listHref} label={labels.allProjects} />
          <Head title={title}>{summary && <p className="lead">{summary}</p>}</Head>
        </>
      }
      after={<EntryCover image={cover} seed={title} ctx={ctx} />}
    />
  );
}
