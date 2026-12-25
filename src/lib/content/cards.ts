import type { ImageValue } from "./values";

/** Trimmed-down projects and posts, as sections list them. */

export type ProjectCard = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  cover: ImageValue;
  tags: string[];
  year: string;
  featured: boolean;
  sample: boolean;
};

export type PostCard = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  cover: ImageValue;
  tags: string[];
  /** ISO timestamp */
  date: string;
  minutes: number;
  sample: boolean;
};

export type Catalog = { projects: ProjectCard[]; posts: PostCard[] };

export const projectHref = (slug: string) => `/projects/${slug}`;
export const postHref = (slug: string) => `/blog/${slug}`;

/** Most used first, so filters lead with what matters. */
export function countTags(items: { tags: string[] }[]): { tag: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const item of items) for (const tag of item.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  return [...counts]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
}
