import { and, eq } from "drizzle-orm";
import sharp from "sharp";
import { getDb } from "@/db";
import { media, mediaFiles } from "@/db/schema";

export const dynamic = "force-dynamic";

const FOREVER = "public, max-age=31536000, immutable";

/** Files that may open in the browser. Anything else downloads instead. */
const OPENS = /^(image|video|audio|font)\/|^application\/pdf$/;

export async function GET(request: Request, { params }: RouteContext<"/media/[id]/[file]">) {
  const { id, file } = await params;
  const found = (await readFile(id, file)) ?? (file === "share.jpg" ? await createShareImage(id) : null);
  if (!found) return new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });

  const headers = new Headers({
    "Content-Type": found.mime,
    "Cache-Control": FOREVER,
    "Accept-Ranges": "bytes",
    "X-Content-Type-Options": "nosniff",
    // An uploaded SVG can contain scripts. Opened on its own, it gets no permissions at all.
    "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; img-src data:; media-src 'self'; sandbox",
    "Content-Disposition": OPENS.test(found.mime) ? "inline" : "attachment",
  });
  // Browsers' built-in PDF viewers don't work inside a sandbox, and PDFs can't script the site anyway.
  if (found.mime === "application/pdf") headers.delete("Content-Security-Policy");

  const range = parseRange(request.headers.get("range"), found.data.length);
  if (range === "invalid") {
    return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${found.data.length}` } });
  }
  const body = range ? found.data.subarray(range.start, range.end + 1) : found.data;
  headers.set("Content-Length", String(body.length));
  if (range) headers.set("Content-Range", `bytes ${range.start}-${range.end}/${found.data.length}`);
  return new Response(new Uint8Array(body), { status: range ? 206 : 200, headers });
}

async function readFile(id: string, file: string) {
  const db = await getDb();
  const [row] = await db
    .select({ mime: mediaFiles.mime, data: mediaFiles.data })
    .from(mediaFiles)
    .where(and(eq(mediaFiles.mediaId, id), eq(mediaFiles.file, file)))
    .limit(1);
  return row ? { mime: row.mime, data: Buffer.from(row.data) } : null;
}

/** Social networks want a JPEG of a set shape. Most images never need one, so it's made on first request. */
async function createShareImage(id: string) {
  const db = await getDb();
  const [item] = await db.select({ src: media.src, kind: media.kind }).from(media).where(eq(media.id, id)).limit(1);
  const largest = item?.kind === "image" ? /\/(\d+\.webp)$/.exec(item.src)?.[1] : undefined;
  const source = largest ? await readFile(id, largest) : null;
  if (!source) return null;
  const data = await sharp(source.data)
    .resize(1200, 630, { fit: "cover", position: "attention" })
    .flatten({ background: "#ffffff" })
    .jpeg({ quality: 82, mozjpeg: true })
    .toBuffer();
  const row = { mediaId: id, file: "share.jpg", mime: "image/jpeg", data };
  await db.insert(mediaFiles).values(row).onConflictDoNothing();
  return row;
}

/** Safari only plays video from servers that answer partial requests. */
function parseRange(header: string | null, size: number): { start: number; end: number } | "invalid" | null {
  const match = /^bytes=(\d*)-(\d*)$/.exec(header ?? "");
  if (!match || (!match[1] && !match[2])) return null;
  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
  return start > end || start >= size ? "invalid" : { start, end };
}
