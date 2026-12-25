export type Embed = { kind: "frame" | "file"; src: string };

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
  const host = url.hostname.replace(/^(www|m)\./, "");
  const parts = url.pathname.split("/").filter(Boolean);

  if (host === "youtu.be" || host === "youtube.com" || host === "youtube-nocookie.com") {
    const id =
      host === "youtu.be"
        ? parts[0]
        : (url.searchParams.get("v") ?? (["embed", "shorts", "live"].includes(parts[0]) ? parts[1] : undefined));
    if (!id || !/^[\w-]{6,}$/.test(id)) return null;
    const start = /^\d+/.exec(url.searchParams.get("t") ?? url.searchParams.get("start") ?? "")?.[0];
    return { kind: "frame", src: `https://www.youtube-nocookie.com/embed/${id}${start ? `?start=${start}` : ""}` };
  }
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const id = parts.find((part) => /^\d+$/.test(part));
    return id ? { kind: "frame", src: `https://player.vimeo.com/video/${id}` } : null;
  }
  if (/\.(mp4|webm|mov|m4v|ogv)$/i.test(url.pathname)) return { kind: "file", src: url.href };
  return { kind: "frame", src: url.href };
}
