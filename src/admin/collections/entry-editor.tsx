"use client";

import { EntryForm, retitled } from "@/admin/entries/entry-form";
import { useEntry } from "@/admin/entries/use-entry";
import { FieldForm } from "@/admin/fields/form";
import { AddressInput } from "@/admin/fields/seo";
import { useLibrary } from "@/admin/library";
import { Field, Input } from "@/admin/ui/form";
import { entryHref, labelOf, optionsOf, readValue, type CollectionCard, type EntryDraft, type EntryField } from "@/lib/content/collections";
import type { Field as FieldSpec } from "@/lib/content/fields";
import { stripHtml, truncate } from "@/lib/text";
import { deleteEntry, duplicateEntry, saveEntry } from "@/server/actions/collections";

/** The input that suits a field, in the terms of the form builder. */
function specOf(field: EntryField, value: unknown, tags: string[]): FieldSpec {
  const base = { name: field.id, label: labelOf(field), help: field.help || undefined };
  switch (field.kind) {
    case "text":
    case "date":
    case "rating":
    case "toggle":
    case "file":
    case "pictures":
      return { ...base, kind: field.kind };
    case "long":
      return { ...base, kind: "textarea", rows: 3 };
    case "rich":
      return { ...base, kind: "rich", roomy: true };
    case "picture":
      return { ...base, kind: "image" };
    case "number":
      return { ...base, kind: "number", before: field.before, after: field.after };
    case "tags":
      return { ...base, kind: "tags", suggestions: tags };
    case "link":
      return { ...base, kind: "href" };
    case "choice": {
      const current = readValue("choice", value);
      const options = optionsOf(field);
      // A choice that was taken off the list stays visible, so it doesn't silently change.
      const all = current && !options.includes(current) ? [current, ...options] : options;
      return { ...base, kind: "select", options: [{ value: "", label: "None" }, ...all.map((option) => ({ value: option, label: option }))] };
    }
  }
}

const isBig = ({ kind }: EntryField) => kind === "long" || kind === "rich" || kind === "pictures";

export function EntryEditor({
  id,
  collection,
  draft: initial,
  readAt,
  siteName,
  site,
}: {
  id: string;
  collection: Omit<CollectionCard, "entries">;
  draft: EntryDraft;
  readAt: number;
  siteName: string;
  site: string;
}) {
  const { fields, singular, pages } = collection;
  const tags = useLibrary().collections.find((other) => other.id === collection.id)?.tags ?? {};
  const entry = useEntry<EntryDraft>({ initial, readAt, send: (input) => saveEntry({ id, ...input }) });
  const { draft, set } = entry;

  // Long texts and picture lists get the wide column. Without any, the rest doesn't need a column of its own.
  const main = fields.some(isBig) ? fields.filter(isBig) : fields;
  const side = fields.filter((field) => !main.includes(field));
  const form = (list: EntryField[]) => (
    <FieldForm
      fields={list.map((field) => specOf(field, draft.values[field.id], tags[field.id] ?? []))}
      value={draft.values}
      onChange={(name, value) => set({ values: { ...draft.values, [name]: value } })}
    />
  );
  const words = fields.find((field) => (field.kind === "long" || field.kind === "rich") && draft.values[field.id]);

  return (
    <EntryForm
      entry={entry}
      noun={singular}
      list={{ label: collection.name, href: `/admin/collections/${collection.id}` }}
      preview={pages ? `/admin/preview/entries/${id}` : undefined}
      address={pages ? entryHref(collection, entry.stored) : undefined}
      duplicate={() => duplicateEntry(id)}
      remove={() => deleteEntry(id, true)}
      seo={
        pages
          ? { fallback: { title: `${draft.title || "Untitled"} – ${siteName}`, description: words ? truncate(stripHtml(String(draft.values[words.id])), 200) : "" }, site }
          : undefined
      }
      details={
        (side.length > 0 || pages) && (
          <>
            {side.length > 0 && form(side)}
            {pages && (
              <Field label="Address" help={entry.stored.status === "published" ? "If you change it, the old address keeps working." : undefined}>
                {(ids) => <AddressInput {...ids} prefix={`/${collection.slug}/`} value={draft.slug} onChange={(slug) => slug && set({ slug })} />}
              </Field>
            )}
          </>
        )
      }
    >
      <Field label="Name">
        {(ids) => (
          <Input {...ids} value={draft.title} onChange={(event) => set(retitled(draft, event.target.value))} maxLength={160} className="!text-lg font-semibold" />
        )}
      </Field>
      {main.length > 0 && form(main)}
    </EntryForm>
  );
}
