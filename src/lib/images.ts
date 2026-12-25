import type { ImageValue } from "@/lib/content/values";

/** Widths prepared for every uploaded image, besides its own full width. */
export const IMAGE_WIDTHS = [480, 960, 1600] as const;
export const MAX_IMAGE_WIDTH = 2560;

const MEDIA = /^\/media\/([a-z0-9]+)\/(\d+)\.webp$/;

/** Candidate files for a library image. Anything hosted elsewhere has just the one. */
export function srcSet(src: string): string | undefined {
  const match = MEDIA.exec(src);
  if (!match) return undefined;
  const [, id, full] = match;
  const widths = [...IMAGE_WIDTHS.filter((w) => w < Number(full)), Number(full)];
  return widths.length > 1 ? widths.map((w) => `/media/${id}/${w}.webp ${w}w`).join(", ") : undefined;
}

/** The smallest prepared file at least `width` wide, for thumbnails. */
export function thumbnail(src: string, width: number): string {
  const match = MEDIA.exec(src);
  if (!match) return src;
  const best = IMAGE_WIDTHS.find((w) => w >= width && w < Number(match[2]));
  return best ? `/media/${match[1]}/${best}.webp` : src;
}

export type Picture = NonNullable<ImageValue>;
