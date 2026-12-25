/** A file in the media library, as the admin sees it. */
export type MediaItem = {
  id: string;
  name: string;
  kind: "image" | "file";
  mime: string;
  src: string;
  size: number;
  width: number | null;
  height: number | null;
  alt: string;
  createdAt: string;
};

/** Pictures the server can resize. */
export const RASTER_TYPES = ["jpg", "jpeg", "png", "webp", "avif", "gif", "tif", "tiff"] as const;

/** Files kept exactly as uploaded. The type comes from this list, never from the browser. */
export const FILE_TYPES: Record<string, string> = {
  svg: "image/svg+xml",
  pdf: "application/pdf",
  mp4: "video/mp4",
  webm: "video/webm",
  mp3: "audio/mpeg",
  m4a: "audio/mp4",
  woff2: "font/woff2",
  woff: "font/woff",
  ttf: "font/ttf",
  otf: "font/otf",
  zip: "application/zip",
};

export const FONT_TYPES = ["woff2", "woff", "ttf", "otf"] as const;

export const extensionOf = (name: string) => /\.([a-z0-9]+)$/i.exec(name)?.[1].toLowerCase() ?? "";

export function fileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(bytes < 10 * 1024 * 1024 ? 1 : 0)} MB`;
}
