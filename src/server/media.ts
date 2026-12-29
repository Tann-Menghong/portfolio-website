import "server-only";
import { desc, inArray, sql } from "drizzle-orm";
import sharp from "sharp";
import { getDb } from "@/db";
import { entries, media, mediaFiles, pages, posts, projects, settings } from "@/db/schema";
import { newId } from "@/lib/id";
import { IMAGE_WIDTHS, MAX_IMAGE_WIDTH } from "@/lib/images";
import { extensionOf, FILE_TYPES, fileSize, RASTER_TYPES, type MediaItem } from "@/lib/media";
import { slugify } from "@/lib/text";
import { Problem } from "./auth";

/** Vercel refuses larger requests before they reach this code. */
export const MAX_UPLOAD = (process.env.VERCEL ? 4 : 25) * 1024 * 1024;
/** Guards against tiny files that unpack into enormous pictures. */
const MAX_PIXELS = 120_000_000;

type StoredFile = { file: string; mime: string; data: Buffer };
type Prepared = Pick<MediaItem, "kind" | "mime" | "width" | "height"> & { files: StoredFile[]; main: string };

export async function listMedia(): Promise<MediaItem[]> {
  const db = await getDb();
  const rows = await db.select().from(media).orderBy(desc(media.createdAt));
  return rows.map((row) => ({ ...row, createdAt: row.createdAt.toISOString() }));
}

export async function storeUpload(file: File): Promise<MediaItem> {
  if (!file.size) throw new Problem(`“${file.name}” is empty.`);
  if (file.size > MAX_UPLOAD) throw new Problem(`“${file.name}” is ${fileSize(file.size)}. The limit is ${fileSize(MAX_UPLOAD)}.`);

  const bytes = Buffer.from(await file.arrayBuffer());
  const extension = extensionOf(file.name);
  const prepared = (RASTER_TYPES as readonly string[]).includes(extension)
    ? await prepareImage(bytes, file.name)
    : await prepareFile(bytes, file.name, extension);

  const id = newId(12);
  const now = new Date();
  const { files, main, ...details } = prepared;
  const row = {
    id,
    name: file.name.replace(/\.[^.]+$/, "").slice(0, 160) || "Untitled",
    src: `/media/${id}/${main}`,
    size: files.find((f) => f.file === main)!.data.length,
    alt: "",
    createdAt: now,
    ...details,
  };
  const db = await getDb();
  await db.batch([db.insert(media).values(row), ...files.map((f) => db.insert(mediaFiles).values({ mediaId: id, ...f }))]);
  return { ...row, createdAt: now.toISOString() };
}

async function prepareImage(bytes: Buffer, name: string): Promise<Prepared> {
  try {
    const { pages: frames = 1, ...meta } = await sharp(bytes, { limitInputPixels: MAX_PIXELS }).metadata();
    const animated = frames > 1 && (meta.format === "gif" || meta.format === "webp");
    // Phones store photos sideways with a note saying how to turn them.
    const { width, height } = meta.autoOrient;
    const full = Math.min(width, MAX_IMAGE_WIDTH);
    const widths = [...IMAGE_WIDTHS.filter((w) => w < full), full];
    const files = await Promise.all(
      widths.map(async (w): Promise<StoredFile> => {
        const image = sharp(bytes, { animated, limitInputPixels: MAX_PIXELS });
        if (!animated) image.autoOrient();
        const data = await image
          .resize({ width: w, withoutEnlargement: true })
          .webp({ quality: 84, smartSubsample: true })
          .toBuffer();
        return { file: `${w}.webp`, mime: "image/webp", data };
      }),
    );
    return { kind: "image", mime: "image/webp", width: full, height: Math.round((height * full) / width), files, main: `${full}.webp` };
  } catch (error) {
    console.error("Image upload:", error);
    throw new Problem(`“${name}” couldn’t be read as an image. Try saving it as a JPEG or PNG first.`);
  }
}

async function prepareFile(bytes: Buffer, name: string, extension: string): Promise<Prepared> {
  const mime = FILE_TYPES[extension];
  if (!mime) {
    throw new Problem(
      /^hei[cf]$/.test(extension)
        ? `“${name}” is in Apple’s HEIC format. Export it as a JPEG first.`
        : `“${name}” isn’t a type this library takes. Use images, PDF, MP4, WebM, MP3, fonts or ZIP.`,
    );
  }
  const main = `${slugify(name.replace(/\.[^.]+$/, "")).slice(0, 60) || "file"}.${extension}`;
  const files = [{ file: main, mime, data: bytes }];
  if (extension !== "svg") return { kind: "file", mime, width: null, height: null, files, main };

  if (!/<svg[\s>]/i.test(bytes.toString("utf8", 0, 4096))) throw new Problem(`“${name}” isn’t a valid SVG.`);
  const size = await sharp(bytes, { limitInputPixels: MAX_PIXELS })
    .metadata()
    .catch(() => null);
  return { kind: "image", mime, width: size?.width ?? null, height: size?.height ?? null, files, main };
}

/** Everywhere a file appears, so nobody deletes a picture that is still on the site. */
export async function findUses(id: string): Promise<{ label: string; href: string }[]> {
  const db = await getDb();
  const needle = `%/media/${id}/%`;
  const has = (...columns: unknown[]) => sql.join(columns.map((column) => sql`${column} like ${needle}`), sql` or `);
  const [inPages, inProjects, inPosts, inEntries, inSettings] = await db.batch([
    db.select({ id: pages.id, title: pages.title }).from(pages).where(has(pages.sections, pages.seo)),
    db.select({ id: projects.id, title: projects.title }).from(projects).where(has(projects.cover, projects.gallery, projects.body, projects.seo)),
    db.select({ id: posts.id, title: posts.title }).from(posts).where(has(posts.cover, posts.body, posts.seo)),
    db.select({ id: entries.id, title: entries.title, collection: entries.collectionId }).from(entries).where(has(entries.values, entries.seo)),
    db.select({ key: settings.key }).from(settings).where(has(settings.value)),
  ]);
  const places: Record<string, { label: string; href: string }> = {
    identity: { label: "Your profile", href: "/admin/settings/profile" },
    seo: { label: "Search and sharing", href: "/admin/settings/sharing" },
    advanced: { label: "Custom code", href: "/admin/settings/code" },
    theme: { label: "Design", href: "/admin/design" },
    header: { label: "Header", href: "/admin/design" },
    footer: { label: "Footer", href: "/admin/design" },
    looks: { label: "Your looks", href: "/admin/design" },
  };
  return [
    ...inPages.map((page) => ({ label: page.title, href: `/admin/editor/${page.id}` })),
    ...inProjects.map((project) => ({ label: project.title, href: `/admin/projects/${project.id}` })),
    ...inPosts.map((post) => ({ label: post.title, href: `/admin/posts/${post.id}` })),
    ...inEntries.map((entry) => ({ label: entry.title, href: `/admin/collections/${entry.collection}/${entry.id}` })),
    ...inSettings.flatMap(({ key }) => places[key] ?? []),
  ];
}

/** How many of these files still appear somewhere. */
export async function countUsed(ids: string[]): Promise<number> {
  const db = await getDb();
  const content = JSON.stringify(
    await db.batch([
      db.select({ sections: pages.sections, seo: pages.seo }).from(pages),
      db.select({ cover: projects.cover, gallery: projects.gallery, body: projects.body, seo: projects.seo }).from(projects),
      db.select({ cover: posts.cover, body: posts.body, seo: posts.seo }).from(posts),
      db.select({ values: entries.values, seo: entries.seo }).from(entries),
      db.select({ value: settings.value }).from(settings),
    ]),
  );
  return ids.filter((id) => content.includes(`/media/${id}/`)).length;
}

export async function removeMedia(ids: string[]): Promise<void> {
  if (!ids.length) return;
  const db = await getDb();
  await db.batch([db.delete(mediaFiles).where(inArray(mediaFiles.mediaId, ids)), db.delete(media).where(inArray(media.id, ids))]);
}
