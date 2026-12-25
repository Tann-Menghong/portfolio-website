import { z } from "zod";
import { newId } from "@/lib/id";
import { stripHtml, truncate } from "@/lib/text";
import { options, type Field } from "./fields";
import {
  bool,
  id,
  imageValue,
  linkValue,
  listOf,
  num,
  oneOf,
  sectionStyle,
  str,
  type RawSection,
  type SectionStyle,
} from "./values";

/*
 * The section library. Each entry says what a section stores, which form fields
 * edit it, and what it contains when first added. To add a new kind of section:
 *   1. describe it here,
 *   2. add a component with the same key in src/site/sections/index.tsx.
 * The editor form, live preview, validation and history all follow from that.
 */

type Definition<S extends z.ZodObject> = {
  label: string;
  description: string;
  group: "Opening" | "Work" | "About you" | "Proof" | "Media" | "Get in touch" | "Building blocks";
  schema: S;
  fields: Field<Extract<keyof z.output<S>, string>>[];
  create: () => Partial<z.input<S>>;
  style?: Partial<SectionStyle>;
};

const define = <S extends z.ZodObject>(definition: Definition<S>) => definition;

const heading: Field<"heading"> = { kind: "textarea", name: "heading", label: "Heading", rows: 2 };
const intro: Field<"intro"> = { kind: "textarea", name: "intro", label: "Introduction", rows: 3 };

const text = (value: unknown, fallback: string) =>
  typeof value === "string" && value.trim() ? value.trim() : fallback;

export const SECTIONS = {
  hero: define({
    label: "Hero",
    description: "The first thing people see: a headline beside your name set as a poster, a photo, or on its own.",
    group: "Opening",
    schema: z.object({
      layout: oneOf(["poster", "banner", "portrait", "statement"], "poster"),
      heading: str(),
      text: str(),
      primary: linkValue,
      secondary: linkValue,
      art: oneOf(["name", "pattern", "image"], "name"),
      artText: str(),
      image: imageValue,
      showStatus: bool(true),
      showSocials: bool(false),
    }),
    fields: [
      {
        kind: "choice",
        name: "layout",
        label: "Layout",
        options: options(["poster", "Beside art"], ["banner", "Banner"], ["portrait", "Photo"], ["statement", "Text only"]),
      },
      { ...heading, label: "Headline" },
      { kind: "textarea", name: "text", label: "Supporting text", rows: 3 },
      { kind: "link", name: "primary", label: "Main button" },
      { kind: "link", name: "secondary", label: "Second link" },
      {
        kind: "select",
        name: "art",
        label: "Artwork",
        options: options(["name", "Your name as a poster"], ["pattern", "Pattern"], ["image", "Your own image"]),
        when: (p) => p.layout === "poster" || p.layout === "banner",
      },
      {
        kind: "text",
        name: "artText",
        label: "Words on the poster",
        placeholder: "Leave empty to use your name",
        when: (p) => (p.layout === "poster" || p.layout === "banner") && p.art === "name",
      },
      {
        kind: "image",
        name: "image",
        label: "Image",
        help: "A portrait works best at 4:5. Leave empty on the photo layout to use your profile photo.",
        when: (p) => p.layout === "portrait" || ((p.layout === "poster" || p.layout === "banner") && p.art === "image"),
      },
      { kind: "toggle", name: "showStatus", label: "Show availability", help: "Set the wording in Settings → Profile." },
      { kind: "toggle", name: "showSocials", label: "Show social links" },
    ],
    create: () => ({
      heading: "Say what you do in one plain sentence.",
      text: "Then add a line about who you do it for, or what you care about.",
      primary: { label: "See my work", href: "/projects", newTab: false },
    }),
    style: { top: "none", bottom: "none", width: "full" },
  }),

  projects: define({
    label: "Projects",
    description: "Your work, pulled from Projects. Choose which ones appear and how.",
    group: "Work",
    schema: z.object({
      heading: str(),
      intro: str(),
      link: linkValue,
      source: oneOf(["featured", "all", "tag", "chosen"], "featured"),
      tag: str(),
      chosen: listOf(z.string()),
      limit: num(0, 60, 0),
      layout: oneOf(["mosaic", "grid", "showcase", "index"], "mosaic"),
      columns: num(2, 4, 2),
      ratio: oneOf(["4/3", "16/10", "1/1", "3/4"], "4/3"),
      showSummary: bool(true),
      showTags: bool(true),
      showYear: bool(true),
      filter: bool(false),
    }),
    fields: [
      heading,
      intro,
      {
        kind: "choice",
        name: "layout",
        label: "Layout",
        options: options(["mosaic", "Mosaic"], ["grid", "Grid"], ["showcase", "Showcase"], ["index", "List"]),
      },
      {
        kind: "select",
        name: "source",
        label: "Which projects",
        options: options(["featured", "Featured projects"], ["all", "Every project"], ["tag", "Projects with a tag"], ["chosen", "Ones I choose"]),
      },
      { kind: "projectTag", name: "tag", label: "Tag", when: (p) => p.source === "tag" },
      { kind: "projects", name: "chosen", label: "Chosen projects", when: (p) => p.source === "chosen" },
      { kind: "slider", name: "limit", label: "Show at most", min: 0, max: 24, step: 1, help: "0 shows all of them." },
      { kind: "slider", name: "columns", label: "Columns", min: 2, max: 4, step: 1, when: (p) => p.layout === "grid" },
      {
        kind: "select",
        name: "ratio",
        label: "Cover shape",
        options: options(["4/3", "Landscape 4:3"], ["16/10", "Wide 16:10"], ["1/1", "Square"], ["3/4", "Portrait 3:4"]),
        when: (p) => p.layout !== "index",
      },
      { kind: "toggle", name: "showSummary", label: "Show summaries" },
      { kind: "toggle", name: "showTags", label: "Show tags" },
      { kind: "toggle", name: "showYear", label: "Show years" },
      { kind: "toggle", name: "filter", label: "Let visitors filter by tag" },
      { kind: "link", name: "link", label: "Link beside the heading" },
    ],
    create: () => ({ heading: "Selected work", link: { label: "All projects", href: "/projects", newTab: false } }),
  }),

  posts: define({
    label: "Writing",
    description: "Recent posts from your blog.",
    group: "Work",
    schema: z.object({
      heading: str(),
      intro: str(),
      link: linkValue,
      tag: str(),
      limit: num(0, 60, 0),
      layout: oneOf(["list", "cards"], "list"),
      showExcerpt: bool(true),
    }),
    fields: [
      heading,
      intro,
      { kind: "choice", name: "layout", label: "Layout", options: options(["list", "List"], ["cards", "Cards"]) },
      { kind: "postTag", name: "tag", label: "Only posts tagged" },
      { kind: "slider", name: "limit", label: "Show at most", min: 0, max: 24, step: 1, help: "0 shows all of them." },
      { kind: "toggle", name: "showExcerpt", label: "Show excerpts" },
      { kind: "link", name: "link", label: "Link beside the heading" },
    ],
    create: () => ({ heading: "Writing", limit: 3, link: { label: "All posts", href: "/blog", newTab: false } }),
  }),

  about: define({
    label: "Text and image",
    description: "A few paragraphs beside a picture, with optional quick facts.",
    group: "About you",
    schema: z.object({
      heading: str(),
      body: str(),
      image: imageValue,
      side: oneOf(["left", "right"], "right"),
      facts: listOf(z.object({ id: id(), label: str(), value: str() })),
      link: linkValue,
    }),
    fields: [
      heading,
      { kind: "rich", name: "body", label: "Text" },
      { kind: "image", name: "image", label: "Image", help: "Leave empty to show a generated pattern." },
      { kind: "choice", name: "side", label: "Image side", options: options(["left", "Left"], ["right", "Right"]) },
      {
        kind: "list",
        name: "facts",
        label: "Quick facts",
        item: "fact",
        title: (i) => text(i.label, "Fact"),
        fields: [
          { kind: "text", name: "label", label: "Label", placeholder: "Based in" },
          { kind: "text", name: "value", label: "Value" },
        ],
        create: () => ({ id: newId(), label: "Label", value: "Value" }),
      },
      { kind: "link", name: "link", label: "Link" },
    ],
    create: () => ({
      heading: "About me",
      body: "<p>Write two or three short paragraphs. What you do, how you got here, and what you’re like to work with.</p>",
    }),
  }),

  text: define({
    label: "Text",
    description: "Headings, paragraphs, lists and links, written freely.",
    group: "Building blocks",
    schema: z.object({
      heading: str(),
      body: str(),
      layout: oneOf(["stacked", "split"], "stacked"),
    }),
    fields: [
      heading,
      { kind: "choice", name: "layout", label: "Layout", options: options(["stacked", "Stacked"], ["split", "Heading beside text"]) },
      { kind: "rich", name: "body", label: "Text" },
    ],
    create: () => ({ heading: "A heading", body: "<p>Start writing here.</p>" }),
  }),

  services: define({
    label: "Services",
    description: "What people can hire you for, with optional prices and links.",
    group: "Work",
    schema: z.object({
      heading: str(),
      intro: str(),
      layout: oneOf(["cards", "rows"], "cards"),
      columns: num(2, 4, 3),
      items: listOf(z.object({ id: id(), icon: str(), title: str(), text: str(), price: str(), link: linkValue })),
    }),
    fields: [
      heading,
      intro,
      { kind: "choice", name: "layout", label: "Layout", options: options(["cards", "Cards"], ["rows", "Rows"]) },
      { kind: "slider", name: "columns", label: "Columns", min: 2, max: 4, step: 1, when: (p) => p.layout === "cards" },
      {
        kind: "list",
        name: "items",
        label: "Services",
        item: "service",
        title: (i) => text(i.title, "Untitled service"),
        fields: [
          { kind: "text", name: "title", label: "Name" },
          { kind: "textarea", name: "text", label: "Description", rows: 3 },
          { kind: "icon", name: "icon", label: "Icon" },
          { kind: "text", name: "price", label: "Price", placeholder: "Optional" },
          { kind: "link", name: "link", label: "Link" },
        ],
        create: () => ({ id: newId(), icon: "sparkles", title: "New service", text: "What it is and who it helps.", price: "" }),
      },
    ],
    create: () => ({
      heading: "What I can help with",
      items: [
        { id: newId(), icon: "layout", title: "First service", text: "What it is, who it’s for and what they get at the end." },
        { id: newId(), icon: "code", title: "Second service", text: "Keep each one to a sentence or two." },
        { id: newId(), icon: "message", title: "Third service", text: "If there’s a typical price or timeline, say so." },
      ],
    }),
  }),

  skills: define({
    label: "Skills",
    description: "Tools and abilities in named groups.",
    group: "About you",
    schema: z.object({
      heading: str(),
      intro: str(),
      layout: oneOf(["columns", "chips", "ticker"], "columns"),
      groups: listOf(z.object({ id: id(), title: str(), skills: listOf(z.string()) })),
    }),
    fields: [
      heading,
      intro,
      {
        kind: "choice",
        name: "layout",
        label: "Layout",
        options: options(["columns", "Columns"], ["chips", "Tags"], ["ticker", "Moving strip"]),
      },
      {
        kind: "list",
        name: "groups",
        label: "Groups",
        item: "group",
        title: (i) => text(i.title, "Untitled group"),
        fields: [
          { kind: "text", name: "title", label: "Group name" },
          { kind: "tags", name: "skills", label: "Skills", placeholder: "Type a skill, press Enter" },
        ],
        create: () => ({ id: newId(), title: "New group", skills: [] }),
      },
    ],
    create: () => ({
      heading: "Tools I use",
      groups: [
        { id: newId(), title: "Design", skills: ["Figma", "Prototyping", "Design systems"] },
        { id: newId(), title: "Code", skills: ["TypeScript", "React", "Node.js"] },
        { id: newId(), title: "Working with people", skills: ["Workshops", "Documentation"] },
      ],
    }),
  }),

  levels: define({
    label: "Skill levels",
    description: "Skills or languages with a bar showing how strong each one is.",
    group: "About you",
    schema: z.object({
      heading: str(),
      intro: str(),
      items: listOf(z.object({ id: id(), name: str(), note: str(), level: num(0, 100, 60) })),
    }),
    fields: [
      heading,
      intro,
      {
        kind: "list",
        name: "items",
        label: "Skills",
        item: "skill",
        title: (i) => text(i.name, "Untitled skill"),
        fields: [
          { kind: "text", name: "name", label: "Name" },
          { kind: "slider", name: "level", label: "Level", min: 0, max: 100, step: 5, unit: "%" },
          { kind: "text", name: "note", label: "Note", placeholder: "Fluent, everyday, learning…" },
        ],
        create: () => ({ id: newId(), name: "New skill", note: "", level: 60 }),
      },
    ],
    create: () => ({
      heading: "Languages",
      items: [
        { id: newId(), name: "First language", note: "Native", level: 100 },
        { id: newId(), name: "Second language", note: "Comfortable", level: 70 },
      ],
    }),
  }),

  timeline: define({
    label: "Timeline",
    description: "Jobs, education, talks or awards in date order.",
    group: "About you",
    schema: z.object({
      heading: str(),
      intro: str(),
      layout: oneOf(["rows", "line"], "rows"),
      items: listOf(
        z.object({ id: id(), period: str(), title: str(), place: str(), text: str(), link: linkValue }),
      ),
      link: linkValue,
    }),
    fields: [
      heading,
      intro,
      { kind: "choice", name: "layout", label: "Layout", options: options(["rows", "Rows"], ["line", "Line with markers"]) },
      {
        kind: "list",
        name: "items",
        label: "Entries",
        item: "entry",
        title: (i) => [text(i.title, "Untitled"), text(i.place, "")].filter(Boolean).join(", "),
        fields: [
          { kind: "text", name: "title", label: "Role or qualification" },
          { kind: "text", name: "place", label: "Company or school" },
          { kind: "text", name: "period", label: "Dates", placeholder: "2023 – now" },
          { kind: "textarea", name: "text", label: "What you did", rows: 3 },
          { kind: "link", name: "link", label: "Link" },
        ],
        create: () => ({ id: newId(), period: "Year – year", title: "Role", place: "Company", text: "" }),
      },
      { kind: "link", name: "link", label: "Link beside the heading", help: "A good place for your CV." },
    ],
    create: () => ({
      heading: "Experience",
      items: [
        { id: newId(), period: "Year – now", title: "Your current role", place: "Company", text: "One or two lines on what you’re responsible for." },
        { id: newId(), period: "Year – year", title: "An earlier role", place: "Company", text: "Mention something you finished or changed." },
      ],
    }),
  }),

  stats: define({
    label: "Numbers",
    description: "A few figures worth remembering, set large.",
    group: "Proof",
    schema: z.object({
      heading: str(),
      items: listOf(z.object({ id: id(), value: str(), label: str() })),
    }),
    fields: [
      heading,
      {
        kind: "list",
        name: "items",
        label: "Numbers",
        item: "number",
        title: (i) => [text(i.value, "0"), text(i.label, "")].filter(Boolean).join(" "),
        fields: [
          { kind: "text", name: "value", label: "Number" },
          { kind: "text", name: "label", label: "What it counts" },
        ],
        create: () => ({ id: newId(), value: "0", label: "What this counts" }),
        max: 6,
      },
    ],
    create: () => ({
      items: [
        { id: newId(), value: "0", label: "projects finished" },
        { id: newId(), value: "0", label: "years of practice" },
        { id: newId(), value: "0", label: "teams worked with" },
      ],
    }),
  }),

  testimonials: define({
    label: "Testimonials",
    description: "Kind words from people you’ve worked with.",
    group: "Proof",
    schema: z.object({
      heading: str(),
      layout: oneOf(["grid", "single"], "grid"),
      items: listOf(z.object({ id: id(), quote: str(), name: str(), role: str(), photo: imageValue })),
    }),
    fields: [
      heading,
      { kind: "choice", name: "layout", label: "Layout", options: options(["grid", "Grid"], ["single", "One at a time"]) },
      {
        kind: "list",
        name: "items",
        label: "Quotes",
        item: "quote",
        title: (i) => text(i.name, "Unnamed"),
        fields: [
          { kind: "textarea", name: "quote", label: "Quote", rows: 4 },
          { kind: "text", name: "name", label: "Name" },
          { kind: "text", name: "role", label: "Job title and company" },
          { kind: "image", name: "photo", label: "Photo" },
        ],
        create: () => ({ id: newId(), quote: "What they said about working with you.", name: "Their name", role: "Job title, company", photo: null }),
      },
    ],
    create: () => ({
      heading: "Kind words",
      items: [
        { id: newId(), quote: "Paste a short quote from someone you’ve worked with. Two sentences is plenty.", name: "Their name", role: "Job title, company" },
        { id: newId(), quote: "Ask them what changed because of your work. Specific beats flattering.", name: "Their name", role: "Job title, company" },
      ],
    }),
  }),

  logos: define({
    label: "Logos",
    description: "Clients, employers or publications in a tidy strip.",
    group: "Proof",
    schema: z.object({
      heading: str(),
      layout: oneOf(["row", "ticker"], "row"),
      mute: bool(true),
      items: listOf(z.object({ id: id(), name: str(), href: str(), image: imageValue })),
    }),
    fields: [
      heading,
      { kind: "choice", name: "layout", label: "Layout", options: options(["row", "Row"], ["ticker", "Moving strip"]) },
      { kind: "toggle", name: "mute", label: "Show logos in one color" },
      {
        kind: "list",
        name: "items",
        label: "Logos",
        item: "logo",
        title: (i) => text(i.name, "Unnamed"),
        fields: [
          { kind: "text", name: "name", label: "Name", help: "Shown as text until you add an image." },
          { kind: "image", name: "image", label: "Logo", help: "SVG or transparent PNG works best." },
          { kind: "href", name: "href", label: "Link" },
        ],
        create: () => ({ id: newId(), name: "Company", href: "", image: null }),
      },
    ],
    create: () => ({
      heading: "People I’ve worked with",
      items: ["Company one", "Company two", "Company three", "Company four"].map((name) => ({ id: newId(), name })),
    }),
  }),

  gallery: define({
    label: "Gallery",
    description: "Photos, illustrations or screenshots that open full size.",
    group: "Media",
    schema: z.object({
      heading: str(),
      intro: str(),
      layout: oneOf(["grid", "masonry", "strip"], "masonry"),
      columns: num(2, 5, 3),
      images: listOf(z.object({ id: id(), image: imageValue, caption: str() })),
    }),
    fields: [
      heading,
      intro,
      {
        kind: "choice",
        name: "layout",
        label: "Layout",
        options: options(["masonry", "Masonry"], ["grid", "Even grid"], ["strip", "Sideways strip"]),
      },
      { kind: "slider", name: "columns", label: "Columns", min: 2, max: 5, step: 1, when: (p) => p.layout !== "strip" },
      {
        kind: "list",
        name: "images",
        label: "Images",
        item: "image",
        title: (i) => text(i.caption, text((i.image as { alt?: string } | null)?.alt, "Image")),
        fields: [
          { kind: "image", name: "image", label: "Image" },
          { kind: "text", name: "caption", label: "Caption" },
        ],
        create: () => ({ id: newId(), image: null, caption: "" }),
      },
    ],
    create: () => ({
      heading: "Gallery",
      images: [1, 2, 3, 4, 5, 6].map(() => ({ id: newId(), image: null, caption: "" })),
    }),
  }),

  video: define({
    label: "Video or embed",
    description: "YouTube, Vimeo, a video file, or any page that allows embedding.",
    group: "Media",
    schema: z.object({
      heading: str(),
      url: str(),
      caption: str(),
      ratio: oneOf(["16/9", "4/3", "1/1", "9/16"], "16/9"),
    }),
    fields: [
      heading,
      { kind: "text", name: "url", label: "Address", placeholder: "https://www.youtube.com/watch?v=…" },
      {
        kind: "select",
        name: "ratio",
        label: "Shape",
        options: options(["16/9", "Widescreen 16:9"], ["4/3", "Classic 4:3"], ["1/1", "Square"], ["9/16", "Vertical 9:16"]),
      },
      { kind: "text", name: "caption", label: "Caption" },
    ],
    create: () => ({}),
  }),

  faq: define({
    label: "Questions",
    description: "Answers people can open one by one.",
    group: "Building blocks",
    schema: z.object({
      heading: str(),
      intro: str(),
      items: listOf(z.object({ id: id(), question: str(), answer: str() })),
    }),
    fields: [
      heading,
      intro,
      {
        kind: "list",
        name: "items",
        label: "Questions",
        item: "question",
        title: (i) => text(i.question, "Untitled question"),
        fields: [
          { kind: "text", name: "question", label: "Question" },
          { kind: "textarea", name: "answer", label: "Answer", rows: 4 },
        ],
        create: () => ({ id: newId(), question: "New question", answer: "" }),
      },
    ],
    create: () => ({
      heading: "Common questions",
      items: [
        { id: newId(), question: "How do we start?", answer: "Describe your first step: a call, a short brief, or an email." },
        { id: newId(), question: "How long does it take?", answer: "Give a range you’re comfortable with." },
      ],
    }),
  }),

  cta: define({
    label: "Call to action",
    description: "One clear next step, on a band of color.",
    group: "Get in touch",
    schema: z.object({
      heading: str(),
      text: str(),
      primary: linkValue,
      secondary: linkValue,
      showArt: bool(true),
    }),
    fields: [
      heading,
      { kind: "textarea", name: "text", label: "Text", rows: 3 },
      { kind: "link", name: "primary", label: "Main button" },
      { kind: "link", name: "secondary", label: "Second link" },
      { kind: "toggle", name: "showArt", label: "Show a pattern beside it" },
    ],
    create: () => ({
      heading: "Have something in mind?",
      text: "Tell me about it. I reply to every message.",
      primary: { label: "Get in touch", href: "/#contact", newTab: false },
    }),
    style: { tone: "accent" },
  }),

  contact: define({
    label: "Contact",
    description: "A form that lands in your inbox here, next to your contact details.",
    group: "Get in touch",
    schema: z.object({
      heading: str(),
      text: str(),
      showForm: bool(true),
      showSubject: bool(false),
      showDetails: bool(true),
      showSocials: bool(true),
    }),
    fields: [
      heading,
      { kind: "textarea", name: "text", label: "Text", rows: 3 },
      { kind: "toggle", name: "showForm", label: "Show the form", help: "Messages arrive in Messages." },
      { kind: "toggle", name: "showSubject", label: "Ask for a subject", when: (p) => p.showForm === true },
      { kind: "toggle", name: "showDetails", label: "Show email, phone and location" },
      { kind: "toggle", name: "showSocials", label: "Show social links" },
    ],
    create: () => ({ heading: "Get in touch", text: "Tell me a little about what you need and when you need it." }),
    style: { anchor: "contact" },
  }),

  html: define({
    label: "Custom HTML",
    description: "Paste any HTML: a map, a booking widget, a newsletter form.",
    group: "Building blocks",
    schema: z.object({ code: str() }),
    fields: [
      {
        kind: "code",
        name: "code",
        label: "HTML",
        language: "html",
        rows: 14,
        help: "This is added to the page exactly as written, scripts included. Only paste code you trust.",
      },
    ],
    create: () => ({ code: "<p>Your HTML goes here.</p>" }),
  }),

  divider: define({
    label: "Divider",
    description: "A line, a strip of pattern, or just some breathing room.",
    group: "Building blocks",
    schema: z.object({ kind: oneOf(["line", "pattern", "space"], "pattern"), size: num(8, 320, 96) }),
    fields: [
      { kind: "choice", name: "kind", label: "Kind", options: options(["line", "Line"], ["pattern", "Pattern"], ["space", "Space"]) },
      { kind: "slider", name: "size", label: "Height", min: 8, max: 320, step: 8, unit: "px", when: (p) => p.kind !== "line" },
    ],
    create: () => ({}),
    style: { top: "none", bottom: "none", width: "full" },
  }),
};

export type SectionType = keyof typeof SECTIONS;
export type SectionProps<T extends SectionType> = z.output<(typeof SECTIONS)[T]["schema"]>;
export type Section<T extends SectionType = SectionType> = {
  [K in T]: { id: string; type: K; hidden: boolean; props: SectionProps<K>; style: SectionStyle };
}[T];

export const SECTION_TYPES = Object.keys(SECTIONS) as SectionType[];

export function isSectionType(type: unknown): type is SectionType {
  return typeof type === "string" && Object.hasOwn(SECTIONS, type);
}

/** Turns stored JSON into a complete section, or null when its type no longer exists. */
export function parseSection(raw: unknown): Section | null {
  if (!raw || typeof raw !== "object") return null;
  const { id: rawId, type, hidden, props, style } = raw as Partial<RawSection>;
  if (!isSectionType(type)) return null;
  return {
    id: typeof rawId === "string" && rawId ? rawId : newId(),
    type,
    hidden: hidden === true,
    props: SECTIONS[type].schema.parse(props && typeof props === "object" ? props : {}),
    style: sectionStyle.parse(style && typeof style === "object" ? style : {}),
  } as Section;
}

export function parseSections(raw: unknown): Section[] {
  return Array.isArray(raw) ? raw.flatMap((entry) => parseSection(entry) ?? []) : [];
}

export function createSection<T extends SectionType>(
  type: T,
  props?: Partial<z.input<(typeof SECTIONS)[T]["schema"]>>,
  style?: Partial<SectionStyle>,
): Section<T> {
  const definition = SECTIONS[type];
  return parseSection({
    id: newId(),
    type,
    hidden: false,
    props: { ...definition.create(), ...props },
    style: { ...definition.style, ...style },
  }) as Section<T>;
}

/** A short name for a section in lists: its heading if it has one, otherwise its kind. */
export function sectionTitle(section: Section): string {
  const props = section.props as Record<string, unknown>;
  return text(props.heading, SECTIONS[section.type].label);
}

/** The page's own opening words, for search results when nobody wrote a description. */
export function pageSummary(sections: Section[]): string {
  for (const section of sections) {
    if (section.hidden) continue;
    const { text, intro } = section.props as Record<string, unknown>;
    for (const words of [text, intro]) {
      const plain = typeof words === "string" ? stripHtml(words) : "";
      if (plain) return truncate(plain, 300);
    }
  }
  return "";
}
