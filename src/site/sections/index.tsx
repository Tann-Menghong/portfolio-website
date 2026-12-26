import { memo, type ComponentType } from "react";
import type { Section, SectionType } from "@/lib/content/sections";
import { embedFor } from "@/lib/embeds";
import type { RenderContext } from "../context";
import { cx } from "../ui/parts";
import { About, Levels, People, Skills, Text, Timeline } from "./about";
import { Columns, Contact, Cta, Divider, Downloads, Faq, Html, Links, Marquee } from "./blocks";
import { chooseEmbed, Compare, EmbedSection, Gallery, PictureSection, Video } from "./media";
import { Hero } from "./opening";
import { Awards, Logos, Stats, Testimonials } from "./proof";
import type { SectionViewProps } from "./shared";
import { choosePosts, chooseProjects, Posts, Pricing, Projects, Services, Steps } from "./work";

const VIEWS = {
  hero: Hero,
  projects: Projects,
  posts: Posts,
  about: About,
  text: Text,
  services: Services,
  steps: Steps,
  pricing: Pricing,
  skills: Skills,
  levels: Levels,
  timeline: Timeline,
  people: People,
  stats: Stats,
  testimonials: Testimonials,
  logos: Logos,
  awards: Awards,
  gallery: Gallery,
  picture: PictureSection,
  compare: Compare,
  video: Video,
  embed: EmbedSection,
  faq: Faq,
  cta: Cta,
  contact: Contact,
  links: Links,
  columns: Columns,
  downloads: Downloads,
  marquee: Marquee,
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
        <View props={section.props} ctx={ctx} as={first ? "h1" : "h2"} id={section.id} tone={style.tone} />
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
    case "embed":
      return chooseEmbed(section.props) === null;
    case "picture":
      return !section.props.image;
    case "compare":
      return !section.props.before || !section.props.after;
    case "marquee":
      return !section.props.words.some((word) => word.trim());
    case "downloads":
      return !section.props.items.some((item) => item.file);
    case "steps":
    case "pricing":
    case "people":
    case "awards":
    case "columns":
      return !opensPage && !section.props.items.length;
    // A page that is about your projects or posts says so even before the first one.
    case "projects":
      return !opensPage && !chooseProjects(section.props, ctx.catalog.projects).length;
    case "posts":
      return !opensPage && !choosePosts(section.props, ctx.catalog.posts).length;
    default:
      return false;
  }
}

const UNTITLED = new Set<SectionType>(["divider", "html", "marquee", "picture"]);

/** The first section with a heading of its own, which not every kind has. */
const firstTitled = (sections: Section[]) => sections.find((s) => !UNTITLED.has(s.type))?.id;

export function PageSections({ sections, ctx }: { sections: Section[]; ctx: RenderContext }) {
  const open = sections.filter((s) => !s.hidden);
  const opening = firstTitled(open);
  const visible = ctx.preview ? open : open.filter((s) => !isEmpty(s, ctx, s.id === opening));
  const lead = firstTitled(visible);
  return visible.map((section) => (
    <SectionBlock key={section.id} section={section} ctx={ctx} first={section.id === lead} />
  ));
}
