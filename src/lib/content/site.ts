import { z } from "zod";
import { themeSchema } from "@/lib/theme/schema";
import { asRecord, bool, day, EDGES, id, imageValue, listOf, oneOf, str, TONES } from "./values";

/** Everything that applies to the whole site rather than to one page. */

export const SOCIAL_PLATFORMS = [
  "github", "linkedin", "x", "instagram", "facebook", "youtube", "tiktok", "telegram", "whatsapp", "threads",
  "bluesky", "mastodon", "discord", "dribbble", "behance", "figma", "codepen", "gitlab", "stackoverflow", "devto",
  "medium", "substack", "spotify", "website",
] as const;
export type SocialPlatform = (typeof SOCIAL_PLATFORMS)[number];

export const socialLink = z.object({
  id: id(),
  platform: oneOf(SOCIAL_PLATFORMS, "website"),
  url: str(),
  label: str(),
});
export type SocialLink = z.output<typeof socialLink>;

export const identitySchema = z.object({
  name: str("Your Name"),
  role: str(""),
  email: str(),
  phone: str(),
  location: str(),
  available: bool(true),
  availableText: str("Available for new work"),
  unavailableText: str("Fully booked right now"),
  photo: imageValue,
  resume: str(),
  socials: listOf(socialLink),
});
export type Identity = z.output<typeof identitySchema>;

/** Always leads to the current résumé, unless a page has taken the address. */
export const RESUME_PATH = "/resume";

const navLink = z.object({ id: id(), label: str(), href: str(), newTab: bool(false) });
export type NavLink = z.output<typeof navLink>;

export const headerSchema = z.object({
  layout: oneOf(["bar", "centered", "pill", "sidebar"], "bar"),
  logo: oneOf(["name", "tile", "image"], "tile"),
  logoImage: imageValue,
  logoHeight: z.number().min(16).max(96).catch(32),
  tone: oneOf(TONES, "plain"),
  /** See-through, laid over whatever opens the page. */
  overlay: bool(false),
  sticky: bool(true),
  links: listOf(navLink),
  buttonLabel: str(),
  buttonHref: str(),
  /** The announcement above the header. No text means no announcement. */
  noticeText: str(),
  noticeHref: str(),
  noticeTone: oneOf(TONES, "accent"),
  noticeClose: bool(true),
  /** The last day it shows. */
  noticeUntil: day(),
});
export type HeaderConfig = z.output<typeof headerSchema>;

export const footerSchema = z.object({
  layout: oneOf(["simple", "columns", "poster"], "simple"),
  tone: oneOf(TONES, "plain"),
  edge: oneOf(EDGES, "straight"),
  text: str(),
  links: listOf(navLink),
  showSocials: bool(true),
  /** {year} and {name} are filled in. */
  copyright: str("© {year} {name}"),
});
export type FooterConfig = z.output<typeof footerSchema>;

/** Wording built into templates, so the site can speak in any voice or language. */
export const LABELS = {
  skip: ["Shortcut for keyboard users", "Skip to content"],
  menu: ["Menu button", "Menu"],
  close: ["Close button", "Close"],
  notice: ["Name of the bar above the header, for screen readers", "Announcement"],
  previous: ["Arrow to the one before", "Previous"],
  next: ["Arrow to the one after", "Next"],
  showEmbed: ["Before loading something from another site, where {site} is its name", "Show content from {site}"],
  themeToggle: ["Light and dark button", "Switch between light and dark"],
  allTags: ["Filter that shows everything", "All"],
  search: ["Search box above a list", "Search"],
  noMatches: ["When a search finds nothing", "Nothing matches that."],
  noEntries: ["Collection with nothing in it", "Nothing here yet."],
  nextEntry: ["Above the next entry of a collection", "Next"],
  noProjects: ["When there’s nothing to show", "Nothing here yet."],
  client: ["Client", "Client"],
  role: ["Role", "Role"],
  year: ["Year", "Year"],
  tools: ["Tools", "Tools"],
  nextProject: ["Above the next project", "Next project"],
  allProjects: ["Link back to the list", "All projects"],
  noPosts: ["When there’s nothing to show", "No posts yet."],
  readTime: ["Reading time, where {n} is the minutes", "{n} min read"],
  morePosts: ["Above more posts", "Keep reading"],
  allPosts: ["Link back to the list", "All posts"],
  email: ["Email", "Email"],
  phone: ["Phone", "Phone"],
  location: ["Location", "Location"],
  elsewhere: ["Social links", "Elsewhere"],
  formName: ["Name", "Your name"],
  formEmail: ["Email", "Your email"],
  formSubject: ["Subject", "Subject"],
  formMessage: ["Message", "Message"],
  formSend: ["Button", "Send message"],
  formSending: ["Button while sending", "Sending…"],
  formSent: ["After sending", "Thanks, your message is on its way. I’ll reply by email."],
  formMissing: ["When something is missing", "Please fill in your name, a valid email and a message."],
  formLimited: ["After too many messages", "That’s a lot of messages. Please try again in an hour."],
  formFailed: ["When sending fails", "That didn’t send. Please try again, or email me directly."],
  formCheck: ["When an answer is missing or wrong", "Please check the answers marked below."],
  formRequired: ["Under a question that needs an answer", "Please answer this one."],
  formInvalid: ["Under an answer that can’t be right", "Please check this one."],
  formOptional: ["Beside questions that can be skipped", "optional"],
  formChoose: ["First line of a menu", "Choose one"],
  locked: ["On a page or project that needs a password", "You need a password to see this."],
  lockedMark: ["Lock beside links to it, for screen readers", "Needs a password"],
  password: ["Password", "Password"],
  unlock: ["Button", "Open"],
  unlocking: ["Button while checking", "Opening…"],
  wrongPassword: ["When it’s wrong", "That isn’t it. Check the password and try again."],
  unlockLimited: ["After too many tries", "That’s a lot of tries. Please wait a few minutes."],
  unlockFailed: ["When something else goes wrong", "That didn’t work. Please try again."],
  unlockScript: ["In browsers without JavaScript", "Opening this takes JavaScript, which is turned off in your browser."],
  notFoundTitle: ["Title", "There’s no page here"],
  notFoundText: ["Text", "The link may be old, or the address may have a typo."],
  notFoundLink: ["Button", "Go to the home page"],
} as const satisfies Record<string, readonly [where: string, fallback: string]>;

export type LabelKey = keyof typeof LABELS;

/** How the settings page arranges them. Every key belongs to exactly one group. */
export const LABEL_GROUPS: { title: string; keys: LabelKey[] }[] = [
  { title: "Lists and collections", keys: ["allTags", "search", "noMatches", "noEntries", "nextEntry"] },
  { title: "Projects", keys: ["allProjects", "nextProject", "noProjects", "client", "role", "year", "tools"] },
  { title: "Posts", keys: ["readTime", "allPosts", "morePosts", "noPosts"] },
  {
    title: "Contact form",
    keys: ["formName", "formEmail", "formSubject", "formMessage", "formSend", "formSending", "formSent", "formMissing", "formLimited", "formFailed"],
  },
  { title: "Forms with your own questions", keys: ["formCheck", "formRequired", "formInvalid", "formOptional", "formChoose"] },
  { title: "Pages with a password", keys: ["locked", "password", "unlock", "unlocking", "wrongPassword", "unlockLimited", "unlockFailed", "unlockScript", "lockedMark"] },
  { title: "Contact details", keys: ["email", "phone", "location", "elsewhere"] },
  { title: "Buttons and shortcuts", keys: ["menu", "close", "previous", "next", "showEmbed", "themeToggle", "notice", "skip"] },
  { title: "Missing page", keys: ["notFoundTitle", "notFoundText", "notFoundLink"] },
];

export type Labels = Record<LabelKey, string>;

export const labelsSchema = z
  .record(z.string(), z.unknown())
  .catch({})
  .transform((stored) => {
    const labels = {} as Labels;
    for (const key of Object.keys(LABELS) as LabelKey[]) {
      const value = stored[key];
      labels[key] = typeof value === "string" && value.trim() ? value : LABELS[key][1];
    }
    return labels;
  });

export const seoSchema = z.object({
  /** Public address, e.g. https://example.com. Used for share images, the sitemap and RSS. */
  siteUrl: str(),
  title: str(),
  description: str(),
  image: imageValue,
  favicon: imageValue,
  language: str("en"),
  /** Dates on the site are worked out here, e.g. Asia/Tokyo. Empty means UTC. */
  timeZone: str(),
  indexable: bool(true),
});
export type SiteSeo = z.output<typeof seoSchema>;

export const advancedSchema = z.object({
  /** Added to <head> and the end of <body> on public pages, exactly as written. */
  headHtml: str(),
  bodyHtml: str(),
  trackViews: bool(true),
  /** Where contact form emails go. Falls back to the public email address. */
  notifyEmail: str(),
});
export type Advanced = z.output<typeof advancedSchema>;

export const SITE_SCHEMAS = {
  identity: identitySchema,
  theme: themeSchema,
  header: headerSchema,
  footer: footerSchema,
  labels: labelsSchema,
  seo: seoSchema,
  advanced: advancedSchema,
} as const;

export type SiteKey = keyof typeof SITE_SCHEMAS;
export type Site = { [K in SiteKey]: z.output<(typeof SITE_SCHEMAS)[K]> };

/** The parts of a site the visual editor changes. */
export type Design = Pick<Site, "theme" | "header" | "footer">;

export function parseSite(stored: Partial<Record<string, unknown>>): Site {
  const read = <K extends SiteKey>(key: K) => SITE_SCHEMAS[key].parse(asRecord(stored[key])) as Site[K];
  return {
    identity: read("identity"),
    theme: read("theme"),
    header: read("header"),
    footer: read("footer"),
    labels: read("labels"),
    seo: read("seo"),
    advanced: read("advanced"),
  };
}
