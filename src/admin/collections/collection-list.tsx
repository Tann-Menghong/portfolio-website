"use client";

import { Ellipsis, ListPlus, PenLine, Plus, Settings2, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useOptimistic, useState } from "react";
import { Button, IconButton } from "@/admin/ui/button";
import { Field, Input, Switch } from "@/admin/ui/form";
import { Empty, PageHeader } from "@/admin/ui/layout";
import { Dialog, Menu, useConfirm } from "@/admin/ui/overlay";
import { Row, rowItemClass, rowsClass } from "@/admin/ui/row";
import { DragHandle, Sortable, SortableItem } from "@/admin/ui/sortable";
import { useNewDialog } from "@/admin/use-new-dialog";
import { useRun } from "@/admin/use-run";
import { STARTERS } from "@/lib/content/starters";
import { createCollection, deleteCollection, reorderCollections } from "@/server/actions/collections";

export type CollectionRow = { id: string; name: string; slug: string; pages: boolean; count: number };

const countOf = (n: number) => (n ? `${n} ${n === 1 ? "entry" : "entries"}` : "Empty");

/** What goes along when a collection is deleted, in words. */
export const lossOf = (n: number) => `${n ? `${n === 1 ? "The entry" : `All ${n} entries`} in it will be deleted too, and pages that show it will leave it out. ` : ""}This can’t be undone.`;

export function CollectionList({ collections, startNew }: { collections: CollectionRow[]; startNew: boolean }) {
  const [rows, predict] = useOptimistic(collections);
  const [creating, setCreating] = useNewDialog(startNew);
  const { run } = useRun();
  const confirm = useConfirm();
  const newButton = (
    <Button variant="primary" icon={Plus} onClick={() => setCreating(true)}>
      New collection
    </Button>
  );

  return (
    <>
      <PageHeader title="Collections" note="For anything that isn’t a project or a post: talks, books, photos, recipes. You decide what each entry has.">
        {rows.length > 0 && newButton}
      </PageHeader>
      {rows.length ? (
        <Sortable
          items={rows}
          idOf={(row) => row.id}
          onReorder={(next) =>
            run(() => {
              predict(next);
              return reorderCollections(next.map((row) => row.id));
            })
          }
        >
          <ul className={rowsClass}>
            {rows.map((row) => (
              <SortableItem key={row.id} id={row.id} className={rowItemClass}>
                {(handle) => (
                  <Row
                    href={`/admin/collections/${row.id}`}
                    title={row.name}
                    note={row.pages ? `${countOf(row.count)}, /${row.slug}/` : countOf(row.count)}
                    handle={<DragHandle {...handle} label={`Move ${row.name}`} />}
                  >
                    <Menu
                      trigger={<IconButton icon={Ellipsis} label={`More for ${row.name}`} />}
                      items={[
                        { label: "Open", icon: PenLine, href: `/admin/collections/${row.id}` },
                        { label: "Fields and settings", icon: Settings2, href: `/admin/collections/${row.id}/setup` },
                        "divider",
                        {
                          label: "Delete",
                          icon: Trash2,
                          danger: true,
                          onSelect: async () => {
                            const sure = await confirm({ title: `Delete “${row.name}”?`, body: lossOf(row.count), action: "Delete collection", danger: true });
                            if (sure) run(() => deleteCollection(row.id), "Collection deleted.");
                          },
                        },
                      ]}
                    />
                  </Row>
                )}
              </SortableItem>
            ))}
          </ul>
        </Sortable>
      ) : (
        <div className="rounded-panel border bg-panel">
          <Empty title="No collections yet" action={newButton}>
            Pick a starting point, such as talks or books, and change its fields until it fits.
          </Empty>
        </div>
      )}
      <NewCollectionDialog open={creating} onOpenChange={setCreating} />
    </>
  );
}

function NewCollectionDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const router = useRouter();
  const { busy, run } = useRun();
  const [name, setName] = useState("");
  const [starter, setStarter] = useState(STARTERS[0].id);
  const [page, setPage] = useState(true);
  const chosen = STARTERS.find(({ id }) => id === starter)!;
  const ready = Boolean(name.trim());

  const create = () => run(() => createCollection({ name, starter, page }), ({ id }) => router.push(`/admin/collections/${id}`));

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="New collection"
      wide
      footer={
        <>
          <Button onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button variant="primary" icon={ListPlus} busy={busy} disabled={!ready} onClick={create}>
            Create collection
          </Button>
        </>
      }
    >
      <form
        className="grid gap-5"
        onSubmit={(event) => {
          event.preventDefault();
          if (ready && !busy) create();
        }}
      >
        <Field label="Name" help="What you’d call all of them together.">
          {(ids) => <Input {...ids} value={name} onChange={(event) => setName(event.target.value)} placeholder="Side projects" maxLength={80} autoFocus />}
        </Field>
        <fieldset>
          <legend className="mb-1.5 text-sm font-medium">Start from</legend>
          <div className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
            {STARTERS.map((option) => (
              <label
                key={option.id}
                className="flex cursor-pointer items-start gap-3 rounded-control border px-3.5 py-2.5 has-checked:border-brand has-checked:bg-brand-soft has-focus-visible:outline-2 has-focus-visible:outline-brand"
              >
                <input
                  type="radio"
                  name="starter"
                  value={option.id}
                  checked={starter === option.id}
                  onChange={() => {
                    setStarter(option.id);
                    // A name that came from a starting point changes along with it. One that was typed stays.
                    if (name === chosen.name) setName(option.name);
                  }}
                  className="mt-1 size-4 shrink-0 accent-brand outline-none"
                />
                <span>
                  <span className="block font-medium">{option.name || "Something else"}</span>
                  <span className="block text-sm text-dim">{option.description}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <Switch label="Make a page that lists them" help="It starts as a draft, for you to publish when it’s ready." checked={page} onChange={setPage} />
        <button type="submit" hidden />
      </form>
    </Dialog>
  );
}
