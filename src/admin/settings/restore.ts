import { BACKUP_FORMAT } from "@/lib/backup";

/** Reads a backup in the browser and sends it to the server piece by piece. */

type Row = Record<string, unknown>;
type StoredFile = { mediaId: string; file: string; mime: string; data: string };
type Content = Record<"settings" | "pages" | "projects" | "posts", Row[]>;

export type Backup = { exportedAt: Date; content: Content; media: Row[]; files: number };
export type Restored = { pages: number; projects: number; posts: number; /** Files too large for this server. */ skipped: number };

const DAMAGED = "This file isn’t a backup from this site, or it’s damaged.";
/** Files make up nearly all of a backup, so they're recognised without reading the whole line. */
const FILE_LINE = '{"table":"files"';

async function* linesOf(file: File): AsyncGenerator<string, void> {
  const reader = file.stream().pipeThrough(new TextDecoderStream()).getReader();
  let parts: string[] = [];
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      let start = 0;
      for (let end = value.indexOf("\n"); end >= 0; end = value.indexOf("\n", start)) {
        yield parts.join("") + value.slice(start, end);
        parts = [];
        start = end + 1;
      }
      parts.push(value.slice(start));
    }
  } finally {
    reader.releaseLock();
  }
  const last = parts.join("");
  if (last.trim()) yield last;
}

/** Checks a backup and reads everything but its files. */
export async function openBackup(file: File): Promise<Backup> {
  let backup: Backup | null = null;
  for await (const line of linesOf(file)) {
    if (backup && line.startsWith(FILE_LINE)) {
      backup.files++;
      continue;
    }
    let data: { portfolio?: number; exportedAt?: string; table?: string; row?: Row };
    try {
      data = JSON.parse(line);
    } catch {
      throw new Error(DAMAGED);
    }
    if (!backup) {
      if (typeof data.portfolio !== "number") throw new Error(DAMAGED);
      if (data.portfolio > BACKUP_FORMAT) throw new Error("This backup comes from a newer version of the site. Update this one first.");
      backup = { exportedAt: new Date(data.exportedAt ?? 0), content: { settings: [], pages: [], projects: [], posts: [] }, media: [], files: 0 };
    } else if (data.table === "media" && data.row) {
      backup.media.push(data.row);
    } else if (data.table && data.row && data.table in backup.content) {
      backup.content[data.table as keyof Content].push(data.row);
    }
  }
  if (!backup?.content.pages.length) throw new Error(DAMAGED);
  return backup;
}

async function send(method: "POST" | "PUT", address: string, body: BodyInit): Promise<Response> {
  const response = await fetch(address, { method, body }).catch(() => {
    throw new Error("Couldn’t reach the server. Check your connection and try again.");
  });
  if (response.ok || response.status === 413) return response;
  const { error } = (await response.json().catch(() => ({}))) as { error?: string };
  throw new Error(error ?? "Something went wrong on the server. Please try again.");
}

const post = async (body: unknown) => {
  const response = await send("POST", "/api/backup", JSON.stringify(body));
  if (response.status === 413) throw new Error("This backup has more text than your host accepts in one go, so nothing was changed.");
  return response;
};

/** Files go first and content last, so a restore that stops halfway leaves the site as it was. */
export async function restoreBackup(file: File, backup: Backup, onProgress: (done: number) => void): Promise<Restored> {
  let skipped = 0;
  let done = 0;
  if (backup.media.length) await post({ media: backup.media });

  const underway = new Set<Promise<void>>();
  for await (const line of linesOf(file)) {
    if (!line.startsWith(FILE_LINE)) continue;
    const { row } = JSON.parse(line) as { row: StoredFile };
    const task = send("PUT", `/api/backup?${new URLSearchParams({ media: row.mediaId, file: row.file, mime: row.mime })}`, bytesOf(row.data)).then(
      (response) => {
        if (response.status === 413) skipped++;
        onProgress(++done);
        underway.delete(task);
      },
    );
    underway.add(task);
    if (underway.size >= 3) await Promise.race(underway);
  }
  await Promise.all(underway);

  const counts = (await (await post({ content: backup.content })).json()) as Omit<Restored, "skipped">;
  return { ...counts, skipped };
}

function bytesOf(base64: string): Uint8Array<ArrayBuffer> {
  const text = atob(base64);
  const bytes = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i);
  return bytes;
}
