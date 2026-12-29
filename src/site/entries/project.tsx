import type { CSSProperties } from "react";
import type { Project } from "@/db/schema";
import { projectHref, type ProjectCard } from "@/lib/content/cards";
import type { ImageValue } from "@/lib/content/values";
import { isBlankHtml } from "@/lib/text";
import { arrows, type RenderContext } from "../context";
import { Lightbox } from "../islands/lightbox";
import { Arrow, LockMark } from "../ui/icon";
import { Cover, Picture, Prose, SmartLink, TextLink } from "../ui/parts";

/** Uploaded covers keep their own shape unless it is extreme; drawn ones become a wide band. */
function coverRatio(image: ImageValue): string {
  if (!image?.width || !image.height) return image ? "16/9" : "21/9";
  return String(Math.min(2.4, Math.max(1.2, image.width / image.height)));
}

export function EntryCover({ image, seed, ctx }: { image: ImageValue; seed: string; ctx: RenderContext }) {
  return (
    <div className="entry-cover">
      <Cover image={image} seed={seed} ctx={ctx} ratio={coverRatio(image)} sizes="(min-width: 1300px) 1240px, 100vw" eager />
    </div>
  );
}

export function BackLink({ href, label }: { href: string | null; label: string }) {
  return href ? (
    <SmartLink href={href} className="text-link back">
      <Arrow />
      {label}
    </SmartLink>
  ) : null;
}

type Shown = Pick<
  Project,
  "title" | "summary" | "cover" | "gallery" | "tools" | "client" | "role" | "year" | "links"
>;

export function ProjectView({
  project,
  html,
  ctx,
  listHref,
  next,
}: {
  project: Shown;
  /** The body, ready for display (see renderRich). */
  html: string;
  ctx: RenderContext;
  listHref: string | null;
  next: ProjectCard | null;
}) {
  const { labels } = ctx.site;
  const facts = [
    { label: labels.client, value: project.client },
    { label: labels.role, value: project.role },
    { label: labels.year, value: project.year },
    { label: labels.tools, value: project.tools.join(", ") },
  ].filter((fact) => fact.value);
  const links = project.links.filter((link) => link.label && link.href);

  return (
    <>
      <article className="entry project-page">
        <BackLink href={listHref} label={labels.allProjects} />
        <header className="entry-head">
          <h1 className="display">{project.title}</h1>
          {project.summary && <p className="lead">{project.summary}</p>}
        </header>
        <EntryCover image={project.cover} seed={project.title} ctx={ctx} />
        <div className="project-body">
          {(facts.length > 0 || links.length > 0) && (
            <aside className="project-facts">
              {facts.length > 0 && (
                <dl>
                  {facts.map((fact) => (
                    <div key={fact.label}>
                      <dt>{fact.label}</dt>
                      <dd>{fact.value}</dd>
                    </div>
                  ))}
                </dl>
              )}
              {links.length > 0 && (
                <div className="project-links">
                  {links.map((link, i) => (
                    <TextLink key={i} link={link} />
                  ))}
                </div>
              )}
            </aside>
          )}
          {!isBlankHtml(html) && <Prose html={html} />}
        </div>
        {project.gallery.length > 0 && (
          <div className="entry-gallery">
            <Lightbox labels={arrows(ctx)}>
              <ul className="gallery gallery-masonry" style={{ "--columns": project.gallery.length > 1 ? 2 : 1 } as CSSProperties}>
                {project.gallery.map((image, i) => (
                  <li key={`${image.src}-${i}`}>
                    <a href={image.src} data-lightbox data-caption="">
                      <Picture image={image} sizes="(min-width: 860px) 50vw, 50vw" />
                    </a>
                  </li>
                ))}
              </ul>
            </Lightbox>
          </div>
        )}
      </article>
      {next && (
        <section className="next" data-tone="soft">
          <div className="next-inner project">
            <div>
              <p className="next-label">{labels.nextProject}</p>
              <h2>
                <SmartLink href={projectHref(next.slug)} className="cover-link">
                  {next.title}
                </SmartLink>
                {next.locked && <LockMark label={labels.lockedMark} />}
              </h2>
              {next.summary && <p className="lead">{next.summary}</p>}
            </div>
            <Cover image={next.cover} seed={next.title} ctx={ctx} ratio="4/3" sizes="(min-width: 760px) 35vw, 100vw" />
          </div>
        </section>
      )}
    </>
  );
}
