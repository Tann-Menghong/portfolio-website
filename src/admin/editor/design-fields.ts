import { options, type Field, type FieldGroup } from "@/lib/content/fields";
import type { FooterConfig, HeaderConfig } from "@/lib/content/site";
import type { SectionStyle } from "@/lib/content/values";
import type { Theme } from "@/lib/theme/schema";
import { newId } from "@/lib/id";

/** Form descriptions for everything that is shared by all pages. */

const TONE_OPTIONS = options(
  ["plain", "Page background"],
  ["soft", "Soft"],
  ["accent", "Accent"],
  ["support", "Support"],
  ["highlight", "Highlight"],
  ["ink", "Dark"],
);

const links = (label: string, help?: string): Extract<Field<"links">, { kind: "list" }> => ({
  kind: "list",
  name: "links",
  label,
  help,
  item: "link",
  title: (item) => String(item.label || "Untitled"),
  fields: [
    { kind: "text", name: "label", label: "Text" },
    { kind: "href", name: "href", label: "Goes to" },
    { kind: "toggle", name: "newTab", label: "Open in a new tab" },
  ],
  create: () => ({ id: newId(), label: "New link", href: "/", newTab: false }),
});

const hasNoticeText = (header: Record<string, unknown>) => Boolean(header.noticeText);

export const HEADER_GROUPS: FieldGroup<keyof HeaderConfig>[] = [
  {
    title: "Menu",
    fields: [
      links("Links"),
      { kind: "text", name: "buttonLabel", label: "Button", placeholder: "Leave empty for no button" },
      { kind: "href", name: "buttonHref", label: "Button goes to", when: (h) => Boolean(h.buttonLabel) },
    ],
  },
  {
    title: "Look",
    fields: [
      {
        kind: "choice",
        name: "layout",
        label: "Layout",
        options: options(["bar", "Bar"], ["centered", "Centered"], ["pill", "Floating"], ["sidebar", "Side"]),
      },
      {
        kind: "choice",
        name: "logo",
        label: "Logo",
        options: options(["tile", "Letter + name"], ["name", "Name"], ["image", "Image"]),
      },
      { kind: "image", name: "logoImage", label: "Logo image", help: "SVG or a transparent PNG works best.", when: (h) => h.logo === "image" },
      { kind: "slider", name: "logoHeight", label: "Logo height", min: 16, max: 96, step: 2, unit: "px", when: (h) => h.logo === "image" },
      {
        kind: "toggle",
        name: "overlay",
        label: "Lay it over the first section",
        help: "The section’s color or picture then runs all the way to the top of the page.",
        when: (h) => h.layout !== "sidebar",
      },
      { kind: "select", name: "tone", label: "Background", options: TONE_OPTIONS, when: (h) => h.overlay !== true || ["pill", "sidebar"].includes(String(h.layout)) },
      {
        kind: "toggle",
        name: "sticky",
        label: "Keep in view while scrolling",
        when: (h) => h.layout === "pill" || (h.layout !== "sidebar" && h.overlay !== true),
      },
    ],
  },
  {
    title: "Announcement",
    fields: [
      {
        kind: "textarea",
        name: "noticeText",
        label: "Text",
        rows: 2,
        placeholder: "Taking on new projects from March",
        help: "Shows in a bar above the header on every page. Leave it empty for no bar.",
      },
      { kind: "href", name: "noticeHref", label: "Goes to", placeholder: "Optional", when: hasNoticeText },
      { kind: "select", name: "noticeTone", label: "Background", options: TONE_OPTIONS, when: hasNoticeText },
      { kind: "date", name: "noticeUntil", label: "Last day", help: "After this it disappears by itself. Leave it empty to keep it.", when: hasNoticeText },
      { kind: "toggle", name: "noticeClose", label: "Let visitors close it", help: "It stays closed for them until you change the text.", when: hasNoticeText },
    ],
  },
];

export const FOOTER_GROUPS: FieldGroup<keyof FooterConfig>[] = [
  {
    title: "Content",
    fields: [
      { kind: "textarea", name: "text", label: "Text", rows: 2 },
      links("Links"),
      { kind: "toggle", name: "showSocials", label: "Show social links", help: "Add them in Settings, under Profile." },
      { kind: "text", name: "copyright", label: "Last line", help: "{year} and {name} are filled in for you." },
    ],
  },
  {
    title: "Look",
    fields: [
      {
        kind: "choice",
        name: "layout",
        label: "Layout",
        options: options(["simple", "Simple"], ["columns", "Columns"], ["poster", "Poster"]),
      },
      { kind: "select", name: "tone", label: "Background", options: TONE_OPTIONS },
      { kind: "edge", name: "edge", label: "Top edge" },
    ],
  },
];

const SPACES = options(["none", "None"], ["small", "Small"], ["normal", "Normal"], ["large", "Large"]);

export const STYLE_GROUPS: FieldGroup<keyof SectionStyle>[] = [
  {
    title: "Background",
    fields: [
      { kind: "select", name: "tone", label: "Color", options: [...TONE_OPTIONS, { value: "custom", label: "A color of your own" }] },
      { kind: "color", name: "color", label: "Your color", help: "The same in light and dark mode", when: (s) => s.tone === "custom" },
      { kind: "image", name: "image", label: "Picture" },
      {
        kind: "slider",
        name: "veil",
        label: "Color over the picture",
        min: 0,
        max: 95,
        step: 5,
        unit: "%",
        help: "More color makes the words easier to read. A dark background gives light words.",
        when: (s) => Boolean(s.image),
      },
      {
        kind: "choice",
        name: "position",
        label: "Keep in view when cropped",
        options: options(["top", "Top"], ["center", "Middle"], ["bottom", "Bottom"]),
        when: (s) => Boolean(s.image),
      },
      { kind: "edge", name: "edge", label: "Top edge" },
    ],
  },
  {
    title: "Size and space",
    fields: [
      {
        kind: "choice",
        name: "width",
        label: "Width",
        options: options(["narrow", "Narrow"], ["normal", "Normal"], ["wide", "Wide"], ["full", "Full"]),
      },
      {
        kind: "choice",
        name: "height",
        label: "Height",
        options: options(["auto", "Fits content"], ["half", "Half screen"], ["screen", "Full screen"]),
      },
      { kind: "choice", name: "top", label: "Space above", options: SPACES },
      { kind: "choice", name: "bottom", label: "Space below", options: SPACES },
    ],
  },
  {
    title: "Text",
    fields: [
      { kind: "choice", name: "align", label: "Alignment", options: options(["start", "Start"], ["center", "Center"]) },
      {
        kind: "choice",
        name: "heading",
        label: "Heading size",
        options: options(["small", "Small"], ["normal", "Normal"], ["large", "Large"], ["huge", "Huge"]),
      },
    ],
  },
  {
    title: "More",
    fields: [
      {
        kind: "choice",
        name: "show",
        label: "Show on",
        options: options(["all", "Every screen"], ["desktop", "Large only"], ["mobile", "Phones only"]),
      },
      {
        kind: "text",
        name: "anchor",
        label: "Link name",
        placeholder: "contact",
        help: "Lets a link jump straight here: “contact” becomes /#contact on the home page.",
      },
      { kind: "text", name: "className", label: "CSS class", help: "For your own rules in Design, under Custom CSS." },
    ],
  },
];

type ThemeField = Field<Extract<keyof Theme, string>>;

export const TYPE_FIELDS: ThemeField[] = [
  { kind: "slider", name: "headingWeight", label: "Heading weight", min: 100, max: 900, step: 10 },
  { kind: "slider", name: "headingSize", label: "Heading size", min: 0.6, max: 1.8, step: 0.02, unit: "×" },
  { kind: "slider", name: "headingTracking", label: "Heading letter spacing", min: -0.08, max: 0.12, step: 0.005, unit: "em" },
  {
    kind: "choice",
    name: "headingCase",
    label: "Heading case",
    options: options(["none", "As typed"], ["uppercase", "UPPER"], ["lowercase", "lower"]),
  },
  { kind: "slider", name: "textSize", label: "Text size", min: 14, max: 22, step: 0.5, unit: "px" },
];

export const SHAPE_FIELDS: ThemeField[] = [
  { kind: "slider", name: "radius", label: "Rounded corners", min: 0, max: 40, step: 1, unit: "px" },
  { kind: "choice", name: "button", label: "Buttons", options: options(["match", "Match"], ["square", "Square"], ["pill", "Pill"]) },
  {
    kind: "choice",
    name: "card",
    label: "Cards",
    options: options(["plain", "Plain"], ["outline", "Outline"], ["filled", "Filled"], ["raised", "Raised"]),
  },
  { kind: "slider", name: "border", label: "Border thickness", min: 0, max: 4, step: 0.5, unit: "px" },
];

export const SPACE_FIELDS: ThemeField[] = [
  { kind: "slider", name: "width", label: "Page width", min: 880, max: 1720, step: 20, unit: "px" },
  { kind: "slider", name: "density", label: "Space between sections", min: 0.5, max: 1.8, step: 0.05, unit: "×" },
  {
    kind: "choice",
    name: "texture",
    label: "Background texture",
    options: options(["none", "None"], ["dots", "Dots"], ["grid", "Grid"], ["grain", "Grain"]),
  },
  {
    kind: "choice",
    name: "motion",
    label: "Movement on scroll",
    options: options(["none", "None"], ["fade", "Fade"], ["rise", "Rise"]),
    help: "Always off for visitors who ask their device for less motion.",
  },
];

export const MODE_FIELDS: ThemeField[] = [
  {
    kind: "choice",
    name: "mode",
    label: "Show visitors",
    options: options(["auto", "Their device’s mode"], ["light", "Light"], ["dark", "Dark"]),
  },
  { kind: "toggle", name: "modeToggle", label: "Let visitors switch", help: "Adds a small button to the header." },
];

export const CODE_FIELDS: ThemeField[] = [
  {
    kind: "code",
    name: "customCss",
    label: "Custom CSS",
    language: "css",
    rows: 12,
    help: "Runs after everything else, so your rules win. Colors are available as var(--accent), var(--bg), var(--text) and so on.",
  },
];
