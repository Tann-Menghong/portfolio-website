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
  lock: str(),
});
export type ProjectDraft = z.output<typeof projectDraft>;

export const postDraft = z.object({
  ...shared,
  excerpt: line(400),
  /** Milliseconds. A later time keeps the post hidden until then; null means the moment it's published. */
  publishedAt: z.number().nullable().catch(null),
});
export type PostDraft = z.output<typeof postDraft>;

/** The date a post carries, or null while it's a draft nobody has given one. */
export function chosenDate(post: { status: "draft" | "published"; publishedAt: Date; createdAt: Date }): number | null {
  const at = post.publishedAt.getTime();
  return post.status === "draft" && at === post.createdAt.getTime() ? null : at;
}
