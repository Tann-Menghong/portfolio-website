import type { CollectionCard } from "./collections";
import type { ImageValue } from "./values";

/** Trimmed-down projects, posts and entries, as sections list them. */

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
  /** Whether it takes a password to see more than this. */
  locked: boolean;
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

export type Catalog = {
  projects: ProjectCard[];
  posts: PostCard[];
  collections: CollectionCard[];
  /** The day this was read, which decides what is still to come. Like 2027-03-31. */
  today: string;
};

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
