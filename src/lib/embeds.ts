import { decoded } from "./text";

export type Embed = { kind: "frame" | "file"; src: string };

/**
 * Sites whose shared links can't be embedded as they are, and how to get from one
 * to the other. A null means the link leads somewhere that has no embeddable version.
 */
const SITES: Record<string, (url: URL, parts: string[]) => string | null> = {
  "youtube.com": youtube,
  "youtube-nocookie.com": youtube,
  "youtu.be": youtube,
  "vimeo.com": vimeo,
  "player.vimeo.com": vimeo,
  "open.spotify.com": (_, parts) => {
    // Links shared from some countries start with a language, like /intl-fr/track/….
    const [kind, id] = parts.filter((part) => part !== "embed" && !part.startsWith("intl-"));
    return kind && id ? `https://open.spotify.com/embed/${kind}/${id}` : null;
  },
  "soundcloud.com": (url, parts) => (parts.length ? `https://w.soundcloud.com/player/?url=${encodeURIComponent(`https://soundcloud.com${url.pathname}`)}` : null),
  "music.apple.com": (url) => `https://embed.music.apple.com${url.pathname}${url.search}`,
  "podcasts.apple.com": (url) => `https://embed.podcasts.apple.com${url.pathname}${url.search}`,
  "figma.com": (url, [first]) => (first === "embed" ? url.href : `https://www.figma.com/embed?embed_host=share&url=${encodeURIComponent(url.href)}`),
  "codepen.io": (url, parts) => {
    if (parts.includes("embed")) return url.href;
    // A person's pen is at /name/pen/id, a team's at /team/name/pen/id.
    const at = parts.findIndex((part) => ["pen", "full", "details"].includes(part));
    return at > 0 && parts[at + 1] ? `https://codepen.io/${parts.slice(0, at).join("/")}/embed/${parts[at + 1]}?default-tab=result` : null;
  },
  "loom.com": (_, [, id]) => (id ? `https://www.loom.com/embed/${id}` : null),
  "docs.google.com": (url, parts) => {
    const path = `https://docs.google.com/${parts.slice(0, parts[2] === "e" ? 4 : 3).join("/")}`;
    if (parts.length < 3) return null;
    if (parts[0] === "presentation") return `${path}/embed`;
    if (parts[0] === "forms") return `${path}/viewform?embedded=true`;
    return parts.includes("pub") ? url.href : `${path}/preview`;
  },
  "drive.google.com": (_, [file, d, id]) => (file === "file" && d === "d" && id ? `https://drive.google.com/file/d/${id}/preview` : null),
  "google.com": (url, parts) => (parts[0] === "maps" ? googleMap(url, parts) : url.href),
  "maps.google.com": (url, parts) => googleMap(url, ["maps", ...parts]),
  "codesandbox.io": (url, parts) => {
    const id = parts[0] === "s" ? parts[1] : parts[0] === "p" ? parts[2] : undefined;
    return id ? `https://codesandbox.io/embed/${id}` : url.href;
  },
  "stackblitz.com": (url) => {
    url.searchParams.set("embed", "1");
    return url.href;
  },
  "instagram.com": (_, [kind, id]) => (["p", "reel", "tv"].includes(kind) && id ? `https://www.instagram.com/p/${id}/embed` : null),
  "tiktok.com": (_, parts) => {
    const id = parts.find((part) => /^\d{8,}$/.test(part));
    return id ? `https://www.tiktok.com/embed/v2/${id}` : null;
  },
  "miro.com": (url, [, board, id]) => (board === "board" && id ? `https://miro.com/app/live-embed/${id}/` : url.href),
};

/** Turns the address someone would copy from their browser into one that can be embedded. */
export function embedFor(input: string): Embed | null {
  const value = input.trim();
  if (!value) return null;
  if (value.startsWith("/media/")) return { kind: "file", src: value };
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
  } catch {
    return null;
  }
  if (!url.hostname.includes(".")) return null;
  const site = SITES[url.hostname.replace(/^(www|m)\./, "")];
  if (site) {
    const src = site(url, url.pathname.split("/").filter(Boolean));
    return src ? { kind: "frame", src } : null;
  }
  return { kind: /\.(mp4|webm|mov|m4v|ogv)$/i.test(url.pathname) ? "file" : "frame", src: url.href };
}

/** A map around any address or place name. */
export function mapFor(place: string): Embed | null {
  const query = place.trim();
  return query ? { kind: "frame", src: `https://www.google.com/maps?q=${encodeURIComponent(query)}&output=embed` } : null;
}

/** Whose page an embed shows, as people would say it. */
export function embedHost({ src }: Embed): string {
  const { hostname } = new URL(src, "https://this.site");
  return hostname.replace(/^(www|embed|player|open|w|docs|drive)\./, "").replace("youtube-nocookie", "youtube");
}

function youtube(url: URL, parts: string[]): string | null {
  const list = url.searchParams.get("list");
  if (parts[0] === "playlist" && list && /^[\w-]+$/.test(list)) return `https://www.youtube-nocookie.com/embed/videoseries?list=${list}`;
  const id =
    url.hostname === "youtu.be"
      ? parts[0]
      : (url.searchParams.get("v") ?? (["embed", "shorts", "live"].includes(parts[0]) ? parts[1] : undefined));
  if (!id || !/^[\w-]{6,}$/.test(id)) return null;
  const start = /^\d+/.exec(url.searchParams.get("t") ?? url.searchParams.get("start") ?? "")?.[0];
  return `https://www.youtube-nocookie.com/embed/${id}${start ? `?start=${start}` : ""}`;
}

function vimeo(_: URL, parts: string[]): string | null {
  const id = parts.find((part) => /^\d+$/.test(part));
  return id ? `https://player.vimeo.com/video/${id}` : null;
}

function googleMap(url: URL, parts: string[]): string | null {
  if (parts[1] === "embed") return url.href;
  const named = ["place", "search"].includes(parts[1]) ? decoded((parts[2] ?? "").replace(/\+/g, " ")) : "";
  const place = named || url.searchParams.get("q") || url.searchParams.get("query") || "";
  return mapFor(place)?.src ?? null;
}
