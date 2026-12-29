"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useEntry } from "@/admin/entries/use-entry";
import { FieldForm } from "@/admin/fields/form";
import { AddressInput } from "@/admin/fields/seo";
import { SettingsForm } from "@/admin/settings/form";
import { Field, Input, Switch } from "@/admin/ui/form";
import { PageHeader, Panel } from "@/admin/ui/layout";
import { useConfirm } from "@/admin/ui/overlay";
import {
  entryField, FIELD_KINDS, labelOf, singularOf, survives, type CollectionDraft, type EntryField, type FieldKind,
} from "@/lib/content/collections";
import { options, type Field as FieldSpec } from "@/lib/content/fields";
import { newId } from "@/lib/id";
import { saveCollection } from "@/server/actions/collections";

const KINDS = options(...(Object.entries(FIELD_KINDS) as [FieldKind, string][]));

const is =
  (...kinds: FieldKind[]) =>
  (field: Record<string, unknown>) =>
    kinds.includes(field.kind as FieldKind);

/** The form for the fields themselves. The panel around it says what it is. */
const fieldList = (singular: string, pages: boolean): FieldSpec[] => [
  {
    kind: "list",
    name: "fields",
    label: "",
    help: `Every ${singular} has a name already. Drag the rest into the order visitors should see it in.`,
    item: "field",
    max: 40,
    title: (field) => labelOf(field as EntryField),
    note: (field) => FIELD_KINDS[field.kind as FieldKind],
    fields: [
      { kind: "text", name: "label", label: "Name" },
      { kind: "select", name: "kind", label: "What goes in it", options: KINDS },
      { kind: "textarea", name: "options", label: "Choices", help: "One per line.", rows: 4, when: is("choice") },
      { kind: "text", name: "before", label: "In front of the number", placeholder: "$", when: is("number") },
      { kind: "text", name: "after", label: "Behind the number", placeholder: "km", when: is("number") },
      { kind: "toggle", name: "button", label: "Make it a button", help: "For the one link that matters most.", when: is("link") },
      { kind: "text", name: "help", label: "Hint", help: "A reminder for you, shown when you fill it in." },
      {
        kind: "toggle",
        name: "listed",
        label: "Show in lists",
        help: pages ? `With this off, it’s only on the ${singular}’s own page.` : "With this off, visitors don’t see it. It can still sort and filter the list.",
        when: (field) => field.kind !== "rich",
      },
    ],
    create: () => ({ ...entryField.parse({ id: newId() }) }),
  },
];

const names = (fields: EntryField[]) => fields.map((field) => `“${labelOf(field)}”`).join(" and ");

export function SetupForm({ id, draft: initial, readAt, used }: { id: string; draft: CollectionDraft; readAt: number; /** How many entries have something in a field, by its id. */ used: Record<string, number> }) {
  const confirm = useConfirm();
  const form = useEntry<CollectionDraft>({
    initial,
    readAt,
    send: (input) => saveCollection({ id, ...input }),
    check: async (draft, stored) => {
      const filled = stored.fields.filter((field) => used[field.id]);
      const now = (field: EntryField) => draft.fields.find((other) => other.id === field.id);
      const gone = filled.filter((field) => !now(field));
      const changed = filled.filter((field) => {
        const next = now(field);
        return next && !survives(field.kind, next.kind);
      });
      if (!gone.length && !changed.length) return true;
      return confirm({
        title: "Save these changes?",
        body: [
          gone.length && `Everything your entries have in ${names(gone)} will be deleted.`,
          changed.length && `What your entries have in ${names(changed)} may not fit the new kind of field, and whatever doesn’t is lost.`,
        ]
          .filter(Boolean)
          .join(" "),
        action: "Save changes",
        danger: true,
      });
    },
  });
  const { draft, stored, set } = form;
  const path = `/admin/collections/${id}`;

  return (
    <>
      <Link href={path} className="-ms-2 mb-2 inline-flex min-h-9 items-center gap-2 rounded-control px-2 text-sm font-medium text-dim hover:text-ink">
        <ArrowLeft size={16} aria-hidden />
        {stored.name}
      </Link>
      <PageHeader title="Fields and settings" />
      <SettingsForm form={{ ...form, save: () => form.save() }}>
        <Panel title="Fields">
          <FieldForm fields={fieldList(draft.singular, draft.pages)} value={draft} onChange={(_, fields) => set({ fields: fields as EntryField[] })} />
        </Panel>
        <Panel title="The collection">
          <div className="grid gap-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Name" help="For all of them, like “Talks”.">
                {(ids) => (
                  <Input
                    {...ids}
                    value={draft.name}
                    maxLength={80}
                    onChange={(event) => {
                      const name = event.target.value;
                      // A guess that nobody corrected is made again.
                      set(draft.singular === singularOf(draft.name) ? { name, singular: singularOf(name) } : { name });
                    }}
                  />
                )}
              </Field>
              <Field label="One of them" help="Used on buttons, like “New talk”.">
                {(ids) => <Input {...ids} value={draft.singular} onChange={(event) => set({ singular: event.target.value })} maxLength={40} />}
              </Field>
            </div>
            <Switch
              label={`Give every ${draft.singular || "entry"} a page of its own`}
              help="With this off, lists show all there is to see."
              checked={draft.pages}
              onChange={(pages) => set({ pages })}
            />
            {draft.pages && (
              <Field label="Address" help={`Each page gets an address below this one, like /${draft.slug}/an-example. If you change it, old links keep working.`}>
                {(ids) => <AddressInput {...ids} prefix="/" value={draft.slug} onChange={(slug) => slug && set({ slug })} />}
              </Field>
            )}
          </div>
        </Panel>
      </SettingsForm>
    </>
  );
}
