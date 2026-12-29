import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { artVars } from "@/admin/art-vars";
import { EntryList } from "@/admin/collections/entry-list";
import { thumbnail } from "@/lib/images";
import { getCollection } from "@/server/admin";
import { requireOwner } from "@/server/auth";
import { getContext } from "@/server/context";
import { Pattern } from "@/site/art/art";

export const metadata: Metadata = { title: "Collection" };

export default async function CollectionPage({ params, searchParams }: PageProps<"/admin/collections/[id]">) {
  await requireOwner();
  const { id } = await params;
  const [found, { site, pairs }, query] = await Promise.all([getCollection(id), getContext(), searchParams]);
  if (!found) notFound();
  const { collection, pictured, shownOn, entries } = found;
  const { slug, name, singular, pages } = collection;
  return (
    <div style={artVars(site.theme)}>
      <EntryList
        key={id}
        collection={{ id, slug, name, singular, pages, pictured }}
        shownOn={shownOn}
        startNew={"new" in query}
        entries={entries.map(({ cover, ...entry }) => ({
          ...entry,
          picture: !pictured ? null : cover ? (
            // eslint-disable-next-line @next/next/no-img-element -- already resized
            <img src={thumbnail(cover.src, 240)} alt="" loading="lazy" />
          ) : (
            <Pattern seed={entry.title} style={site.theme.art} pairs={pairs} />
          ),
        }))}
      />
    </div>
  );
}
