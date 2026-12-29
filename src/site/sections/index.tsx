import { memo, type ComponentType, type CSSProperties } from "react";
import type { Section, SectionType } from "@/lib/content/sections";
import type { SectionStyle } from "@/lib/content/values";
import { embedFor } from "@/lib/embeds";
import { askable } from "@/lib/forms";
import { ownTone } from "@/lib/theme/css";
import type { Theme } from "@/lib/theme/schema";
import type { RenderContext } from "../context";
import { edgeProps } from "../edges";
import { cx, Picture } from "../ui/parts";
import { About, Levels, People, Skills, Text, Timeline } from "./about";
import { Columns, Contact, Cta, Divider, Downloads, Faq, Form, Html, Links, Marquee } from "./blocks";
import { Collection, collectionOf, entriesOf } from "./collection";
import { chooseEmbed, Compare, EmbedSection, Gallery, PictureSection, Video } from "./media";
import { Hero } from "./opening";
import { Awards, Logos, Stats, Testimonials } from "./proof";
import type { SectionViewProps } from "./shared";
import { choosePosts, chooseProjects, Posts, Pricing, Projects, Services, Steps } from "./work";

const VIEWS = {
  hero: Hero,
  projects: Projects,
  posts: Posts,
  collection: Collection,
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
  form: Form,
  links: Links,
  columns: Columns,
  downloads: Downloads,
  marquee: Marquee,
  html: Html,
  divider: Divider,
} satisfies { [T in SectionType]: ComponentType<never> };

/** Tokens for a background color that belongs to this section alone. */
function ownColors({ tone, color, image }: SectionStyle, theme: Theme): Record<`--${string}`, string> {
  if (tone !== "custom") return {};
  const tokens = ownTone(color, theme);
  if (!image) return tokens;
  // Over a picture, the stylesheet sets the quieter shades itself.
  const { "--bg": bg, "--text": text, "--accent": accent, "--on-accent": onAccent } = tokens;
  return { "--bg": bg, "--text": text, "--accent": accent, "--on-accent": onAccent };
}

/** Memoised so that typing in the editor only redraws the section being changed. */
const SectionBlock = memo(function SectionBlock({ section, ctx, titled, opens }: { section: Section; ctx: RenderContext; titled: boolean; opens: boolean }) {
  const { style } = section;
  const View = VIEWS[section.type] as ComponentType<SectionViewProps<unknown>>;
  const { style: edge, ...cut } = edgeProps(style.edge);
  const colors = ownColors(style, ctx.site.theme);
  return (
    <section
      id={style.anchor || undefined}
      className={cx("section", `section-${section.type}`, style.className)}
      data-tone={style.tone}
      data-top={style.top}
      data-bottom={style.bottom}
      data-width={style.width}
      data-height={style.height}
      data-align={style.align}
      data-heading={style.heading}
      data-show={style.show}
      {...cut}
      data-backdrop={style.image ? "" : undefined}
      data-section={ctx.preview ? section.id : undefined}
      style={{ ...colors, ...edge } as CSSProperties}
    >
      {/* A header laid over this section borrows its colors, and can't see the ones set here. */}
      {opens && ctx.site.header.overlay && style.tone === "custom" && (
        <style>{`:root{${Object.entries(colors).map(([name, value]) => `${name.replace("--", "--own-")}:${value}`).join(";")}}`}</style>
      )}
      {style.image && (
        <div className="backdrop" data-position={style.position} style={{ "--veil": style.veil / 100 } as CSSProperties} aria-hidden="true">
          <Picture image={{ ...style.image, alt: "" }} eager={opens} />
        </div>
      )}
      <div className="inner">
        <View props={section.props} ctx={ctx} as={titled ? "h1" : "h2"} id={section.id} look={style} />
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
    case "form":
      return !askable(section.props.questions).some((question) => question.kind !== "title");
    // A page that is about your projects, posts or talks says so even before the first one.
    case "projects":
      return !opensPage && !chooseProjects(section.props, ctx.catalog.projects).length;
    case "posts":
      return !opensPage && !choosePosts(section.props, ctx.catalog.posts).length;
    case "collection": {
      const collection = collectionOf(section.props, ctx);
      return !opensPage && !(collection && entriesOf(section.props, collection, ctx).length);
    }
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
  return visible.map((section, i) => (
    <SectionBlock key={section.id} section={section} ctx={ctx} titled={section.id === lead} opens={i === 0} />
  ));
}
