import { Problem } from "@/server/auth";
import { ownerRoute } from "@/server/api";
import { restoreContent, restoreFile, restoreMediaRows, streamBackup } from "@/server/backup";
import { refreshSite } from "@/server/publish";

export const dynamic = "force-dynamic";

export const GET = ownerRoute(async () => {
  const day = new Date().toISOString().slice(0, 10);
  return new Response(streamBackup(), {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Content-Disposition": `attachment; filename="portfolio-${day}.backup"`,
      "Cache-Control": "no-store",
    },
  });
});

/*
 * The browser reads the backup and sends it in pieces, because hosts limit how
 * large one request may be: the media list, then each file, then the content.
 */
export const POST = ownerRoute(async (request) => {
  const body = (await request.json().catch(() => null)) as { media?: unknown; content?: unknown } | null;
  if (body?.media) {
    await restoreMediaRows(body.media);
    return Response.json({});
  }
  if (body?.content) {
    const counts = await restoreContent(body.content);
    refreshSite();
    return Response.json(counts);
  }
  throw new Problem("This backup couldn’t be read.");
});

export const PUT = ownerRoute(async (request) => {
  const query = new URL(request.url).searchParams;
  const data = Buffer.from(await request.arrayBuffer());
  await restoreFile(query.get("media") ?? "", query.get("file") ?? "", query.get("mime") ?? "", data);
  return Response.json({});
});
