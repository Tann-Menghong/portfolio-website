import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Editor } from "@/admin/editor/editor";
import { LibraryProvider } from "@/admin/library";
import { MediaPickerProvider } from "@/admin/media/picker";
import { getEditorData } from "@/server/admin";
import { requireOwner } from "@/server/auth";
import { getLibrary } from "@/server/library";

export const metadata: Metadata = { title: "Edit page" };

export default async function EditorPage({ params, searchParams }: PageProps<"/admin/editor/[id]">) {
  await requireOwner();
  const [{ id }, { panel }] = await Promise.all([params, searchParams]);
  const [data, library] = await Promise.all([getEditorData(id), getLibrary()]);
  if (!data) notFound();
  return (
    <LibraryProvider value={library}>
      <MediaPickerProvider>
        {/* The key starts afresh when switching to another page. */}
        <Editor key={id} id={id} {...data} startIn={panel === "design" || panel === "page" ? panel : "sections"} />
      </MediaPickerProvider>
    </LibraryProvider>
  );
}
