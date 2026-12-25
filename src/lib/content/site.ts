import { z } from "zod";
import { themeSchema } from "@/lib/theme/schema";
import { bool, id, imageValue, listOf, oneOf, str } from "./values";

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

const navLink = z.object({ id: id(), label: str(), href: str(), newTab: bool(false) });
export type NavLink = z.output<typeof navLink>;

export const headerSchema = z.object({
  layout: oneOf(["bar", "centered", "pill", "sidebar"], "bar"),
  logo: oneOf(["name", "tile", "image"], "tile"),
  logoImage: imageValue,
  logoHeight: z.number().min(16).max(96).catch(32),
  sticky: bool(true),
  links: listOf(navLink),
  buttonLabel: str(),
  buttonHref: str(),
});
export type HeaderConfig = z.output<typeof headerSchema>;

export const footerSchema = z.object({
  layout: oneOf(["simple", "columns", "poster"], "simple"),
  tone: oneOf(["plain", "soft", "accent", "support", "highlight", "ink"], "plain"),
  text: str(),
  links: listOf(navLink),
  showSocials: bool(true),
  /** {year} and {name} are filled in. */
  copyright: str("© {year} {name}"),
});
export type FooterConfig = z.output<typeof footerSchema>;

/** Wording built into templates, so the site can speak in any voice or language. */
export const LABELS = {
  skip: ["Skip link for keyboard users", "Skip to content"],
  menu: ["Open menu button", "Menu"],
  close: ["Close button", "Close"],
  themeToggle: ["Colour mode button", "Switch between light and dark"],
  allTags: ["Filter: show everything", "All"],
  noProjects: ["When no projects match", "Nothing here yet."],
  noPosts: ["When there are no posts", "No posts yet."],
  client: ["Project fact: client", "Client"],
  role: ["Project fact: role", "Role"],
  year: ["Project fact: year", "Year"],
  tools: ["Project fact: tools", "Tools"],
  nextProject: ["Under a project", "Next project"],
  allProjects: ["Back link on a project", "All projects"],
  allPosts: ["Back link on a post", "All posts"],
  morePosts: ["Under a post", "Keep reading"],
  readTime: ["Reading time ({n} is the minutes)", "{n} min read"],
  email: ["Contact detail: email", "Email"],
  phone: ["Contact detail: phone", "Phone"],
  location: ["Contact detail: location", "Location"],
  elsewhere: ["Contact detail: social links", "Elsewhere"],
  formName: ["Form: name", "Your name"],
  formEmail: ["Form: email", "Your email"],
  formSubject: ["Form: subject", "Subject"],
  formMessage: ["Form: message", "Message"],
  formSend: ["Form: button", "Send message"],
  formSending: ["Form: button while sending", "Sending…"],
  formSent: ["Form: after sending", "Thanks, your message is on its way. I’ll reply by email."],
  formMissing: ["Form: something is missing", "Please fill in your name, a valid email and a message."],
  formLimited: ["Form: too many messages", "That’s a lot of messages. Please try again in an hour."],
  formFailed: ["Form: something went wrong", "That didn’t send. Please try again, or email me directly."],
  notFoundTitle: ["Missing page: title", "There’s no page here"],
  notFoundText: ["Missing page: text", "The link may be old, or the address may have a typo."],
  notFoundLink: ["Missing page: button", "Go to the home page"],
} as const satisfies Record<string, readonly [where: string, fallback: string]>;

export type LabelKey = keyof typeof LABELS;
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
  const read = <K extends SiteKey>(key: K) => {
    const value = stored[key];
    return SITE_SCHEMAS[key].parse(value && typeof value === "object" ? value : {}) as Site[K];
  };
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
