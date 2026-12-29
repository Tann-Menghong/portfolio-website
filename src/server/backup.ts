import "server-only";
import { and, asc, eq, ne, notInArray, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { collections, entries, media, mediaFiles, pages, posts, projects, revisions, settings } from "@/db/schema";
import { collectionDraft, entryDraft } from "@/lib/content/collections";
import { postDraft, projectDraft } from "@/lib/content/entries";
import { SITE_SCHEMAS, type SiteKey } from "@/lib/content/site";
import { asRecord, bool, seoValue, str, type RawSection } from "@/lib/content/values";
import { cleanPath } from "@/lib/text";
import { BACKUP_FORMAT, type Restored } from "@/lib/backup";
import { FILE_TYPES } from "@/lib/media";
import { parseLocks } from "@/lib/locks";
import { parseLooks } from "@/lib/theme/looks";
import { Problem } from "./auth";
import { cleanSections } from "./clean";
import { cleanValues } from "./collections";
import { LOCKS_KEY } from "./locks";
import { LOOKS_KEY } from "./looks";
import { cleanRich } from "./rich";

/*
 * A backup is a text file with one JSON object per line: a header, then every
 * setting, page, project, post and collection, then the media library with its
 * files. It holds no account, no sessions, no messages and no visitor counts.
 * Passwords for pages are in it as hashes, so those pages stay closed when restored.
 */

const isSiteKey = (key: string): key is SiteKey => Object.hasOwn(SITE_SCHEMAS, key);

export function streamBackup(): ReadableStream<Uint8Array> {
  const lines = backupLines();
  const encoder = new TextEncoder();
  return new ReadableStream({
    async pull(controller) {
      const { value, done } = await lines.next();
      if (done) controller.close();
      else controller.enqueue(encoder.encode(`${JSON.stringify(value)}\n`));
    },
    async cancel() {
      await lines.return(undefined);
    },
  });
}

async function* backupLines(): AsyncGenerator<unknown, void> {
  const db = await getDb();
  yield { portfolio: BACKUP_FORMAT, exportedAt: new Date().toISOString() };
  for (const { key, value } of await db.select().from(settings)) {
    if (isSiteKey(key) || key === "redirects" || key === LOOKS_KEY || key === LOCKS_KEY) yield { table: "settings", row: { key, value } };
  }
  for (const row of await db.select().from(pages)) yield { table: "pages", row };
  for (const row of await db.select().from(projects).orderBy(asc(projects.position))) yield { table: "projects", row };
  for (const row of await db.select().from(posts)) yield { table: "posts", row };
  for (const row of await db.select().from(collections)) yield { table: "collections", row };
  for (const row of await db.select().from(entries)) yield { table: "entries", row };
  for (const row of await db.select().from(media)) yield { table: "media", row };
  // One file at a time, so a large library never has to fit in memory.
  const files = await db
    .select({ mediaId: mediaFiles.mediaId, file: mediaFiles.file })
    .from(mediaFiles)
    .where(ne(mediaFiles.file, "share.jpg"));
  for (const { mediaId, file } of files) {
    const [row] = await db
      .select()
      .from(mediaFiles)
      .where(and(eq(mediaFiles.mediaId, mediaId), eq(mediaFiles.file, file)));
    if (row) yield { table: "files", row: { mediaId, file, mime: row.mime, data: Buffer.from(row.data).toString("base64") } };
  }
}

const date = z.union([z.string(), z.number()]).pipe(z.coerce.date()).catch(() => new Date());
const key = z.string().regex(/^[a-z0-9]{4,40}$/i);
const stamps = { id: key, createdAt: date, updatedAt: date };

const pageRow = z.object({
  ...stamps,
  slug: str().transform(cleanPath),
  title: z.string().min(1),
  status: z.enum(["draft", "published"]).catch("draft"),
  sections: z.unknown().transform((sections) => cleanSections(sections) as unknown as RawSection[]),
  seo: seoValue,
  lock: str(),
});
const projectRow = projectDraft.extend({
  ...stamps,
  slug: z.string().min(1),
  body: str().transform(cleanRich),
  position: z.number().int().catch(0),
  sample: bool(false),
});
const postRow = postDraft.extend({
  ...stamps,
  slug: z.string().min(1),
  body: str().transform(cleanRich),
  publishedAt: date,
  sample: bool(false),
});
const collectionRow = collectionDraft.extend({ ...stamps, slug: z.string().min(1), position: z.number().int().catch(0) });
const entryRow = entryDraft.extend({ ...stamps, collectionId: key, slug: z.string().min(1), position: z.number().int().catch(0) });
const settingRow = z.object({ key: z.string(), value: z.unknown() });
const mediaRow = z.object({
  id: key,
  name: str("Untitled"),
  kind: z.enum(["image", "file"]),
  mime: z.string(),
  src: z.string().regex(/^\/media\/[\w./-]+$/),
  size: z.number().int().catch(0),
  width: z.number().int().positive().nullable().catch(null),
  height: z.number().int().positive().nullable().catch(null),
  alt: str(),
  createdAt: date,
});

const contentRows = z.object({
  settings: z.array(settingRow),
  pages: z.array(pageRow),
  projects: z.array(projectRow),
  posts: z.array(postRow),
  // Backups from before there were collections have neither.
  collections: z.array(collectionRow).default([]),
  entries: z.array(entryRow).default([]),
});

export async function restoreMediaRows(input: unknown): Promise<void> {
  const rows = z.array(mediaRow).safeParse(input);
  if (!rows.success) throw new Problem("This backup’s media list is damaged, so nothing was changed.");
  const db = await getDb();
  const [first, ...rest] = rows.data.map((row) => db.insert(media).values(row).onConflictDoNothing());
  if (first) await db.batch([first, ...rest]);
}

const SAFE_TYPES = new Set(["image/webp", ...Object.values(FILE_TYPES)]);

export async function restoreFile(mediaId: string, file: string, mime: string, data: Buffer): Promise<void> {
  if (!key.safeParse(mediaId).success || !/^[\p{L}\p{M}\p{N}._-]{1,120}$/u.test(file) || !SAFE_TYPES.has(mime)) {
    throw new Problem("This backup contains a file that can’t be restored.");
  }
  const db = await getDb();
  await db.insert(mediaFiles).values({ mediaId, file, mime, data }).onConflictDoNothing();
}

/** Replaces all content in one step: either everything is restored or nothing changes. */
export async function restoreContent(input: unknown): Promise<Restored> {
  const parsed = contentRows.safeParse(input);
  if (!parsed.success) throw new Problem("This backup is damaged or incomplete, so nothing was changed.");
  const content = parsed.data;
  if (!content.pages.some((page) => page.slug === "")) throw new Problem("This backup has no home page, so nothing was changed.");

  const db = await getDb();
  const now = new Date();
  const values = content.settings.flatMap(({ key, value }): { key: string; value: unknown; updatedAt: Date }[] => {
    if (key === "redirects") return [{ key, value: z.record(z.string(), z.string()).catch({}).parse(value), updatedAt: now }];
    if (key === LOOKS_KEY) return [{ key, value: parseLooks(value), updatedAt: now }];
    if (key === LOCKS_KEY) return [{ key, value: parseLocks(value), updatedAt: now }];
    if (!isSiteKey(key)) return [];
    const object = asRecord(value);
    // Wording is stored as differences only; everything else as complete documents.
    return [{ key, value: key === "labels" ? object : SITE_SCHEMAS[key].parse(object), updatedAt: now }];
  });
  const filled = content.entries.flatMap((row) => {
    const collection = content.collections.find(({ id }) => id === row.collectionId);
    return collection ? [{ ...row, values: cleanValues(collection.fields, row.values) }] : [];
  });
  await db.batch([
    db.delete(pages),
    db.delete(projects),
    db.delete(posts),
    db.delete(entries),
    db.delete(collections),
    ...values.map((row) =>
      db.insert(settings).values(row).onConflictDoUpdate({ target: settings.key, set: { value: row.value, updatedAt: now } }),
    ),
    ...content.pages.map((row) => db.insert(pages).values({ ...row, status: row.slug === "" ? "published" : row.status, updatedAt: now })),
    ...content.projects.map((row) => db.insert(projects).values({ ...row, updatedAt: now })),
    ...content.posts.map((row) => db.insert(posts).values({ ...row, updatedAt: now })),
    ...content.collections.map((row) => db.insert(collections).values({ ...row, updatedAt: now })),
    ...filled.map((row) => db.insert(entries).values({ ...row, updatedAt: now })),
    db.delete(revisions).where(and(eq(revisions.entity, "page"), notInArray(revisions.entityId, sql`(select id from pages)`))),
  ]);
  return { pages: content.pages.length, projects: content.projects.length, posts: content.posts.length, collections: content.collections.length };
}
