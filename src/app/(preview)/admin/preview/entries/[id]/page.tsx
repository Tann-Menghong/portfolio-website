import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { getDb } from "@/db";
import { collections, entries } from "@/db/schema";
import { requireOwner } from "@/server/auth";
import { around, renderTexts } from "@/server/collections";
import { getContext } from "@/server/context";
import { EntryView } from "@/site/entries/entry";
import { DraftFrame } from "@/site/frame/draft";

export default async function EntryPreviewPage({ params }: PageProps<"/admin/preview/entries/[id]">) {
  await requireOwner();
  const { id } = await params;
  const db = await getDb();
  const [[found], ctx] = await Promise.all([
    db.select({ entry: entries, collection: collections }).from(entries).innerJoin(collections, eq(entries.collectionId, collections.id)).where(eq(entries.id, id)),
    getContext(),
  ]);
  if (!found) notFound();
  const { entry, collection } = found;
  return (
    <DraftFrame ctx={ctx} live={entry.status === "published"}>
      <EntryView entry={entry} collection={collection} html={renderTexts(collection.fields, entry.values)} ctx={ctx} {...await around(entry, collection, ctx)} />
    </DraftFrame>
  );
}
