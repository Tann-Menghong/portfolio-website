import { z } from "zod";
import { bool, imageValue, linkValue, listOf, oneOf, seoValue, str } from "./values";

/** What the project and post editors send back, checked again on the server. */

const words = listOf(z.string().trim().min(1).max(60)).transform((list) => [...new Set(list)]);
const line = (max: number) => str().transform((text) => text.trim().slice(0, max));

const shared = {
  title: line(160),
  slug: str(),
  body: str(),
  cover: imageValue,
  tags: words,
  status: oneOf(["draft", "published"], "draft"),
  seo: seoValue,
};

export const projectDraft = z.object({
  ...shared,
  summary: line(400),
  gallery: listOf(imageValue).transform((images) => images.filter((image) => image !== null)),
  tools: words,
  client: line(120),
  role: line(120),
  year: line(40),
  links: listOf(linkValue).transform((links) => links.filter((link) => link.label || link.href)),
  featured: bool(false),
});
export type ProjectDraft = z.output<typeof projectDraft>;

export const postDraft = z.object({
  ...shared,
  excerpt: line(400),
  /** Milliseconds. A time in the future keeps the post hidden until then. */
  publishedAt: z.number().catch(() => Date.now()),
});
export type PostDraft = z.output<typeof postDraft>;
