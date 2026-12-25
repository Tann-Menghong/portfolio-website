import { memo, type ComponentType } from "react";
import type { Section, SectionType } from "@/lib/content/sections";
import { embedFor } from "@/lib/embeds";
import type { RenderContext } from "../context";
import { cx } from "../ui/parts";
import { About, Levels, Skills, Text, Timeline } from "./about";
import { Contact, Cta, Divider, Faq, Html } from "./blocks";
import { Gallery, Video } from "./media";
import { Hero } from "./opening";
import { Logos, Stats, Testimonials } from "./proof";
import type { SectionViewProps } from "./shared";
import { choosePosts, chooseProjects, Posts, Projects, Services } from "./work";

const VIEWS = {
  hero: Hero,
  projects: Projects,
  posts: Posts,
  about: About,
  text: Text,
  services: Services,
  skills: Skills,
  levels: Levels,
  timeline: Timeline,
  stats: Stats,
  testimonials: Testimonials,
  logos: Logos,
  gallery: Gallery,
  video: Video,
  faq: Faq,
  cta: Cta,
  contact: Contact,
  html: Html,
  divider: Divider,
} satisfies { [T in SectionType]: ComponentType<never> };

/** Memoised so that typing in the editor only redraws the section being changed. */
const SectionBlock = memo(function SectionBlock({ section, ctx, first }: { section: Section; ctx: RenderContext; first: boolean }) {
  const { style } = section;
  const View = VIEWS[section.type] as ComponentType<SectionViewProps<unknown>>;
  return (
    <section
      id={style.anchor || undefined}
      className={cx("section", `section-${section.type}`, style.className)}
      data-tone={style.tone}
      data-top={style.top}
      data-bottom={style.bottom}
      data-width={style.width}
      data-align={style.align}
      data-show={style.show}
      data-section={ctx.preview ? section.id : undefined}
    >
      <div className="inner">
        <View props={section.props} ctx={ctx} as={first ? "h1" : "h2"} id={section.id} />
      </div>
    </section>
  );
});

/** Sections with nothing to show yet stay visible while editing, but visitors never see them. */
function isEmpty(section: Section, ctx: RenderContext, opensPage: boolean): boolean {
  switch (section.type) {
    case "gallery":
      return !section.props.images.some((entry) => entry.image);
    case "video":
      return embedFor(section.props.url) === null;
    // A page that is about your projects or posts says so even before the first one.
    case "projects":
      return !opensPage && !chooseProjects(section.props, ctx.catalog.projects).length;
    case "posts":
      return !opensPage && !choosePosts(section.props, ctx.catalog.posts).length;
    default:
      return false;
  }
}

/** The first section with a heading of its own. Dividers and raw HTML don't have one. */
const firstTitled = (sections: Section[]) => sections.find((s) => s.type !== "divider" && s.type !== "html")?.id;

export function PageSections({ sections, ctx }: { sections: Section[]; ctx: RenderContext }) {
  const open = sections.filter((s) => !s.hidden);
  const opening = firstTitled(open);
  const visible = ctx.preview ? open : open.filter((s) => !isEmpty(s, ctx, s.id === opening));
  const lead = firstTitled(visible);
  return visible.map((section) => (
    <SectionBlock key={section.id} section={section} ctx={ctx} first={section.id === lead} />
  ));
}
