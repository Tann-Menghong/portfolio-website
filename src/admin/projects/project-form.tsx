"use client";

import { useState } from "react";
import { EntryForm, retitled } from "@/admin/entries/entry-form";
import { useEntry } from "@/admin/entries/use-entry";
import { FieldForm } from "@/admin/fields/form";
import { LockInput } from "@/admin/fields/lock";
import { GalleryInput, ImageInput, type GalleryImage } from "@/admin/fields/pictures";
import { RichInput } from "@/admin/fields/rich";
import { AddressInput } from "@/admin/fields/seo";
import { TagsInput } from "@/admin/fields/small";
import { useLibrary } from "@/admin/library";
import { Field, Input, Switch, Textarea } from "@/admin/ui/form";
import { projectHref } from "@/lib/content/cards";
import type { ProjectDraft } from "@/lib/content/entries";
import type { Field as FieldSpec } from "@/lib/content/fields";
import type { LinkValue } from "@/lib/content/values";
import { newId } from "@/lib/id";
import { deleteProject, duplicateProject, saveProject } from "@/server/actions/projects";

/** Lists get ids while they're being edited, so entries can be moved around. */
type ProjectState = Omit<ProjectDraft, "gallery" | "links"> & { gallery: GalleryImage[]; links: (LinkValue & { id: string })[] };

const LINKS: FieldSpec[] = [
  {
    kind: "list",
    name: "links",
    label: "Links",
    help: "The live site, the code, an article about it.",
    item: "link",
    title: (link) => String(link.label || "Untitled"),
    fields: [
      { kind: "text", name: "label", label: "Text" },
      { kind: "href", name: "href", label: "Goes to" },
      { kind: "toggle", name: "newTab", label: "Open in a new tab" },
    ],
    create: () => ({ id: newId(), label: "Visit the site", href: "", newTab: true }),
  },
];

export function ProjectForm({ id, draft: initial, readAt, siteName, site }: { id: string; draft: ProjectDraft; readAt: number; siteName: string; site: string }) {
  const library = useLibrary();
  const [start] = useState<ProjectState>(() => ({
    ...initial,
    gallery: initial.gallery.map((image, i) => ({ id: `image-${i}`, image })),
    links: initial.links.map((link, i) => ({ id: `link-${i}`, ...link })),
  }));
  const entry = useEntry<ProjectState>({
    initial: start,
    readAt,
    send: ({ draft, ...rest }) => saveProject({ id, ...rest, draft: { ...draft, gallery: draft.gallery.map(({ image }) => image) } }),
  });
  const { draft, set } = entry;

  return (
    <EntryForm
      entry={entry}
      noun="project"
      list={{ label: "Projects", href: "/admin/projects" }}
      preview={`/admin/preview/projects/${id}`}
      address={projectHref(entry.stored.slug)}
      duplicate={() => duplicateProject(id)}
      remove={() => deleteProject(id, true)}
      seo={{ fallback: { title: `${draft.title || "Untitled"} – ${siteName}`, description: draft.summary }, site, locked: draft.lock !== "" }}
      details={
        <>
          <Field label="Cover" help={draft.cover ? undefined : "Without one, artwork is drawn in your colors."}>
            {(ids) => <ImageInput id={ids.id} value={draft.cover} onChange={(cover) => set({ cover })} />}
          </Field>
          <Field label="Tags" help="Visitors can filter your work by these.">
            {(ids) => <TagsInput id={ids.id} value={draft.tags} onChange={(tags) => set({ tags })} suggestions={library.projectTags} />}
          </Field>
          <div className="grid grid-cols-2 gap-x-3 gap-y-5">
            <Field label="Year">{(ids) => <Input {...ids} value={draft.year} onChange={(event) => set({ year: event.target.value })} maxLength={40} />}</Field>
            <Field label="Client">{(ids) => <Input {...ids} value={draft.client} onChange={(event) => set({ client: event.target.value })} maxLength={120} />}</Field>
          </div>
          <Field label="Your role">
            {(ids) => <Input {...ids} value={draft.role} onChange={(event) => set({ role: event.target.value })} maxLength={120} placeholder="Design and build" />}
          </Field>
          <Field label="Tools">{(ids) => <TagsInput id={ids.id} value={draft.tools} onChange={(tools) => set({ tools })} suggestions={library.tools} />}</Field>
          <FieldForm fields={LINKS} value={draft} onChange={(_, links) => set({ links: links as ProjectState["links"] })} />
          <Switch
            label="Featured"
            help="Project sections can be set to show only featured work."
            checked={draft.featured}
            onChange={(featured) => set({ featured })}
          />
          <Field label="Address" help={entry.stored.status === "published" ? "If you change it, the old address keeps working." : undefined}>
            {(ids) => <AddressInput {...ids} prefix="/projects/" value={draft.slug} onChange={(slug) => slug && set({ slug })} />}
          </Field>
          <LockInput value={draft.lock} onChange={(lock) => set({ lock })} help="Visitors only see the name, summary and cover until they enter it." />
        </>
      }
    >
      <Field label="Name">
        {(ids) => (
          <Input {...ids} value={draft.title} onChange={(event) => set(retitled(draft, event.target.value))} maxLength={160} className="!text-lg font-semibold" />
        )}
      </Field>
      <Field label="Summary" help="One or two sentences, shown on cards and at the top of the page.">
        {(ids) => <Textarea {...ids} value={draft.summary} onChange={(event) => set({ summary: event.target.value })} rows={2} maxLength={400} />}
      </Field>
      <Field label="The story">
        {(ids) => (
          <RichInput id={ids.id} label="The story" value={draft.body} onChange={(body) => set({ body })} placeholder="What was the problem, what did you do, and how did it turn out?" />
        )}
      </Field>
      <div className="grid gap-1.5">
        <h2 className="text-sm font-medium">Images</h2>
        <p className="text-sm text-dim">Shown below the story. Visitors can open them full size.</p>
        <GalleryInput value={draft.gallery} onChange={(gallery) => set({ gallery })} createId={newId} />
      </div>
    </EntryForm>
  );
}
