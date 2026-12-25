"use client";

import { useSyncExternalStore } from "react";
import { EntryForm, retitled } from "@/admin/entries/entry-form";
import { useEntry } from "@/admin/entries/use-entry";
import { ImageInput } from "@/admin/fields/pictures";
import { RichInput } from "@/admin/fields/rich";
import { AddressInput } from "@/admin/fields/seo";
import { TagsInput } from "@/admin/fields/small";
import { useLibrary } from "@/admin/library";
import { Field, Input, Textarea } from "@/admin/ui/form";
import { postHref } from "@/lib/content/cards";
import type { PostDraft } from "@/lib/content/entries";
import { stripHtml, truncate } from "@/lib/text";
import { deletePost, duplicatePost, savePost } from "@/server/actions/posts";

const everyMinute = (tick: () => void) => {
  const timer = setInterval(tick, 60_000);
  return () => clearInterval(timer);
};
const never = () => () => {};

const useIsLater = (at: number | null) => useSyncExternalStore(everyMinute, () => at !== null && at > Date.now(), () => false);

/** A time as `datetime-local` wants it: 2026-04-20T09:00, in the reader's own time zone. */
function toLocal(at: number): string {
  const date = new Date(at);
  return new Date(at - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

export function PostForm({ id, draft: initial, readAt, siteName, site }: { id: string; draft: PostDraft; readAt: number; siteName: string; site: string }) {
  const library = useLibrary();
  const entry = useEntry<PostDraft>({ initial, readAt, send: (input) => savePost({ id, ...input }) });
  const { draft, set } = entry;
  const later = useIsLater(draft.publishedAt);
  // The server doesn't know the reader's time zone, so it leaves the box empty.
  const date = useSyncExternalStore(never, () => (draft.publishedAt === null ? "" : toLocal(draft.publishedAt)), () => "");

  return (
    <EntryForm
      entry={entry}
      noun="post"
      list={{ label: "Posts", href: "/admin/posts" }}
      preview={`/admin/preview/posts/${id}`}
      address={postHref(entry.stored.slug)}
      scheduled={later}
      duplicate={() => duplicatePost(id)}
      remove={() => deletePost(id, true)}
      seo={{
        fallback: { title: `${draft.title || "Untitled"} – ${siteName}`, description: draft.excerpt || truncate(stripHtml(draft.body), 200) },
        site,
      }}
      details={
        <>
          <Field label="Cover" optional>
            {(ids) => <ImageInput id={ids.id} value={draft.cover} onChange={(cover) => set({ cover })} />}
          </Field>
          <Field
            label="Date"
            help={
              later
                ? "The post goes live at this time. It can take about ten minutes to show up everywhere."
                : draft.status === "draft"
                  ? "Leave empty to use the day you publish. A later date schedules the post."
                  : "A later date hides the post until then."
            }
          >
            {(ids) => (
              <Input
                {...ids}
                type="datetime-local"
                value={date}
                onChange={(event) => set({ publishedAt: event.target.value ? new Date(event.target.value).getTime() : null })}
              />
            )}
          </Field>
          <Field label="Tags">
            {(ids) => <TagsInput id={ids.id} value={draft.tags} onChange={(tags) => set({ tags })} suggestions={library.postTags} />}
          </Field>
          <Field label="Address" help={entry.stored.status === "published" ? "If you change it, the old address keeps working." : undefined}>
            {(ids) => <AddressInput {...ids} prefix="/blog/" value={draft.slug} onChange={(slug) => slug && set({ slug })} />}
          </Field>
        </>
      }
    >
      <Field label="Title">
        {(ids) => (
          <Input {...ids} value={draft.title} onChange={(event) => set(retitled(draft, event.target.value))} maxLength={160} className="!text-lg font-semibold" />
        )}
      </Field>
      <Field label="Summary" optional help="Shown in lists and under the title.">
        {(ids) => <Textarea {...ids} value={draft.excerpt} onChange={(event) => set({ excerpt: event.target.value })} rows={2} maxLength={400} />}
      </Field>
      <Field label="Text">{(ids) => <RichInput id={ids.id} label="Text" value={draft.body} onChange={(body) => set({ body })} />}</Field>
    </EntryForm>
  );
}
