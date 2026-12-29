/** Turns a title into the last part of a web address. Keeps letters from any alphabet. */
export function slugify(input: string): string {
  return input
    .normalize("NFKD")
    // Only strip accents from Latin letters; in other scripts marks change the word.
    .replace(/(\p{Script=Latin})\p{M}+/gu, "$1")
    .normalize("NFC")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
}

/** Page addresses may have several parts, like work/2024. */
export function cleanPath(input: string): string {
  return input.split("/").map(slugify).filter(Boolean).join("/");
}

/** True while an address is just the title it was made from, numbered or not, rather than something typed. */
export function followsTitle(slug: string, title: string, make: (title: string) => string = slugify): boolean {
  const base = make(title);
  return Boolean(base) && (slug === base || (slug.startsWith(`${base}-`) && /^\d+$/.test(slug.slice(base.length + 1))));
}

export function stripHtml(html: string): string {
  return html
    .replace(/<(\/p|\/h\d|\/li|br\s*\/?)>/gi, " ")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

export const escapeHtml = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** True when a rich text value has nothing to show. */
export function isBlankHtml(html: string): boolean {
  return !/<(img|hr|iframe)\b/i.test(html) && stripHtml(html) === "";
}

/** Files are rarely named for reading: "yellow_house-02" becomes "Yellow house 02". */
export function readableName(file: string): string {
  const name = file.trim();
  // Someone who used spaces has already named it for reading.
  const words = /\s/.test(name) ? name : name.replace(/[-_]+/g, " ").trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), max * 0.6)).trimEnd()}…`;
}

/** Links typed into the admin may not run script. */
export function safeHref(href: string): string {
  const value = href.trim();
  if (!value) return "";
  if (/^(https?:|mailto:|tel:|sms:|\/|#|\?)/i.test(value)) return value;
  if (/^[a-z][a-z0-9+.-]*:/i.test(value) && !/^[\w.-]+:\d/.test(value)) return "";
  if (/^[^\s@/]+@[^\s@/]+\.[^\s@/]+$/.test(value)) return `mailto:${value}`;
  if (/^[\w-]+(\.[\w-]+)+([/?#:]|$)/.test(value)) return `https://${value}`;
  return `/${value}`;
}

export const isExternal = (href: string) => /^https?:/i.test(href);

export function fillIn(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (whole, key) => (key in values ? String(values[key]) : whole));
}

/** Undoes percent-encoding. Text that only looks encoded, like "100%", stays as it is. */
export function decoded(text: string): string {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}

/** Address segments arrive percent-encoded, which matters for slugs in other alphabets. */
export const slugFrom = (segments: string | string[] | undefined): string => decoded([segments ?? ""].flat().join("/")).normalize("NFC");

/** Arabic, Hebrew, Persian and other scripts that run right to left. */
export function textDirection(language: string): "rtl" | undefined {
  return /^(ar|ckb|dv|fa|he|ps|sd|ur|yi)\b/i.test(language) ? "rtl" : undefined;
}

export function isTimeZone(name: string): boolean {
  try {
    return Boolean(name && new Intl.DateTimeFormat("en", { timeZone: name }));
  } catch {
    return false;
  }
}

/** Today's date where the site's owner is, as 2027-03-31. An empty time zone means UTC. */
export function dayIn(timeZone: string, now = new Date()): string {
  // Swedish dates are written year first, which also puts them in order.
  return new Intl.DateTimeFormat("sv", { timeZone: timeZone || "UTC" }).format(now);
}

/** The site's address as people read it aloud, for previews in the admin. */
export const siteHost = (siteUrl: string) => siteUrl.replace(/^https?:\/\//, "") || "your-site.com";
