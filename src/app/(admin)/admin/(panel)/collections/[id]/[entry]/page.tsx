import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EntryEditor } from "@/admin/collections/entry-editor";
import { siteHost } from "@/lib/text";
import { getEntryForm } from "@/server/admin";
import { requireOwner } from "@/server/auth";
import { getSite } from "@/server/content";

export const metadata: Metadata = { title: "Edit entry" };

export default async function EntryPage({ params }: PageProps<"/admin/collections/[id]/[entry]">) {
  await requireOwner();
  const { id, entry } = await params;
  const [form, site] = await Promise.all([getEntryForm(entry), getSite()]);
  if (!form || form.collection.id !== id) notFound();
  const { slug, name, singular, pages, fields } = form.collection;
  return (
    <EntryEditor
      key={entry}
      id={entry}
      collection={{ id, slug, name, singular, pages, fields }}
      draft={form.draft}
      readAt={form.readAt}
      siteName={site.identity.name}
      site={siteHost(site.seo.siteUrl)}
    />
  );
}
