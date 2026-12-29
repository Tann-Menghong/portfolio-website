import { z } from "zod";
import { listOf } from "./content/values";

/** A password that pages and projects can ask for. Several of them may share one. */
const lock = z.object({
  id: z.string().regex(/^[\w-]{1,40}$/),
  /** What the owner calls it. Visitors never see this. */
  name: z.string().trim().min(1).max(60).catch("Password"),
  hash: z.string().min(1),
});
export type Lock = z.output<typeof lock>;

export const parseLocks = (raw: unknown): Lock[] => listOf(lock).parse(raw);

/** Short enough to say over the phone. With the limit on tries, long enough not to be guessed. */
export const SHORTEST_PASSWORD = 6;

const WORDS =
  "amber anchor apple aspen atlas autumn bakery bamboo basil beacon birch blanket breeze bridge brook cabin canoe canvas castle cedar cherry clover cobalt comet copper coral cotton cricket dahlia delta denim desert dune eagle ember falcon feather fern fjord flint forest fossil garden ginger glacier granite harbor hazel heron honey indigo island ivory jasmine juniper kettle lagoon lantern lemon lilac linen lotus maple marble meadow mint mosaic nectar north oasis ocean olive orbit orchard otter paper pebble pepper pine planet plum pocket prairie quartz quiet rabbit raven reef ribbon river robin saffron sage sail satin shadow silver sparrow spruce summit sunset thistle thunder timber tulip velvet violet walnut willow winter".split(" ");

/** Something like "harbor-maple-27": easy to read out, and nobody's birthday. */
export function suggestPassword(): string {
  const [a, b, c] = crypto.getRandomValues(new Uint32Array(3));
  const first = a % WORDS.length;
  // Never the same word twice.
  const second = (first + 1 + (b % (WORDS.length - 1))) % WORDS.length;
  return `${WORDS[first]}-${WORDS[second]}-${10 + (c % 90)}`;
}
