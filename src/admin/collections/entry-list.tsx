"use client";

import { ArrowLeft, Copy, Ellipsis, Eye, EyeOff, ImagePlus, PenLine, Plus, Search, Settings2, SquareArrowOutUpRight, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useOptimistic, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { NewEntryDialog } from "@/admin/entries/new-entry";
import { useMediaPicker } from "@/admin/media/shared";
import { Button, buttonClass, IconButton } from "@/admin/ui/button";
import { Input } from "@/admin/ui/form";
import { Badge, Empty, PageHeader } from "@/admin/ui/layout";
import { Menu, useConfirm } from "@/admin/ui/overlay";
import { Row, rowItemClass, rowsClass } from "@/admin/ui/row";
import { DragHandle, Sortable, SortableItem } from "@/admin/ui/sortable";
import { useNewDialog } from "@/admin/use-new-dialog";
import { useRun } from "@/admin/use-run";
import { entryHref } from "@/lib/content/collections";
import {
  createCollectionPage, createEntriesFrom, createEntry, deleteCollection, deleteEntry, duplicateEntry, publishDrafts, reorderEntries, setEntryStatus,
} from "@/server/actions/collections";
import { lossOf } from "./collection-list";

export type EntryRow = { id: string; slug: string; title: string; note: string; status: "draft" | "published"; picture: ReactNode };
type Info = { id: string; slug: string; name: string; singular: string; pages: boolean; pictured: boolean };

/** From this many on, looking for one takes longer than typing its name. */
const MANY = 10;

export function EntryList({
  collection,
  entries,
  shownOn,
  startNew,
}: {
  collection: Info;
  entries: EntryRow[];
  /** Pages with a section for this collection. */
  shownOn: { id: string; title: string; status: "draft" | "published" }[];
  startNew: boolean;
}) {
  const { id, name, singular } = collection;
  const [rows, predict] = useOptimistic(entries);
  const [creating, setCreating] = useNewDialog(startNew);
  const [query, setQuery] = useState("");
  const { run } = useRun();
  const router = useRouter();
  const confirm = useConfirm();
  const pick = useMediaPicker();
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = words.length ? rows.filter((row) => words.every((word) => `${row.title} ${row.note}`.toLowerCase().includes(word))) : rows;
  const drafts = rows.filter((row) => row.status === "draft").length;
  const newButton = (
    <Button variant="primary" icon={Plus} onClick={() => setCreating(true)}>
      New {singular}
    </Button>
  );

  const setStatus = (entry: EntryRow, status: EntryRow["status"]) =>
    run(() => {
      predict(rows.map((row) => (row.id === entry.id ? { ...row, status } : row)));
      return setEntryStatus(entry.id, status);
    });

  const list = (
    <ul className={rowsClass}>
      {shown.map((row) => (
        <SortableItem key={row.id} id={row.id} className={rowItemClass}>
          {(handle) => (
            <Row
              href={`/admin/collections/${id}/${row.id}`}
              title={row.title}
              note={row.note}
              handle={!words.length && <DragHandle {...handle} label={`Move ${row.title}`} />}
              picture={row.picture}
              badges={row.status === "draft" && <Badge>Draft</Badge>}
            >
              <Menu
                trigger={<IconButton icon={Ellipsis} label={`More for ${row.title}`} />}
                items={[
                  { label: "Edit", icon: PenLine, href: `/admin/collections/${id}/${row.id}` },
                  collection.pages &&
                    (row.status === "published"
                      ? { label: "View", icon: SquareArrowOutUpRight, href: entryHref(collection, row), newTab: true }
                      : { label: "Preview", icon: SquareArrowOutUpRight, href: `/admin/preview/entries/${row.id}`, newTab: true }),
                  { label: "Duplicate", icon: Copy, onSelect: () => run(() => duplicateEntry(row.id), "Duplicated. The copy is a draft.") },
                  row.status === "published"
                    ? { label: "Unpublish", icon: EyeOff, onSelect: () => setStatus(row, "draft") }
                    : { label: "Publish", icon: Eye, onSelect: () => setStatus(row, "published") },
                  "divider",
                  {
                    label: "Delete",
                    icon: Trash2,
                    danger: true,
                    onSelect: async () => {
                      const sure = await confirm({ title: `Delete “${row.title}”?`, body: "This can’t be undone.", action: `Delete ${singular}`, danger: true });
                      if (sure) run(() => deleteEntry(row.id), "Deleted.");
                    },
                  },
                ]}
              />
            </Row>
          )}
        </SortableItem>
      ))}
    </ul>
  );

  return (
    <>
      <Link href="/admin/collections" className="-ms-2 mb-2 inline-flex min-h-9 items-center gap-2 rounded-control px-2 text-sm font-medium text-dim hover:text-ink">
        <ArrowLeft size={16} aria-hidden />
        Collections
      </Link>
      <PageHeader title={name} note={<Whereabouts pages={shownOn} onCreate={() => run(() => createCollectionPage(id), (page) => router.push(`/admin/editor/${page.id}`))} />}>
        <Menu
          trigger={<IconButton icon={Ellipsis} label={`More for ${name}`} />}
          items={[
            collection.pictured && {
              label: "Add several from pictures",
              icon: ImagePlus,
              onSelect: async () => {
                const pictures = await pick({ accept: "image", multiple: true });
                if (!pictures.length) return;
                const chosen = pictures.map(({ name, src, alt, width, height }) => ({ name, image: { src, alt, width, height } }));
                run(() => createEntriesFrom(id, chosen), ({ count }) => void toast.success(`Added ${count} as ${count === 1 ? "a draft" : "drafts"}.`));
              },
            },
            drafts > 0 && {
              label: "Publish all drafts",
              icon: Eye,
              hint: String(drafts),
              onSelect: async () => {
                const sure = await confirm({ title: `Publish ${drafts === 1 ? "1 draft" : `all ${drafts} drafts`}?`, body: "Visitors will see them right away.", action: "Publish" });
                if (sure) run(() => publishDrafts(id), "Everything here is public now.");
              },
            },
            "divider",
            {
              label: "Delete collection",
              icon: Trash2,
              danger: true,
              onSelect: async () => {
                const sure = await confirm({ title: `Delete “${name}”?`, body: lossOf(rows.length), action: "Delete collection", danger: true });
                if (sure) run(() => deleteCollection(id, true));
              },
            },
          ]}
        />
        <Link href={`/admin/collections/${id}/setup`} className={buttonClass({})}>
          <Settings2 size={16} aria-hidden />
          <span>
            Fields<span className="max-sm:hidden"> and settings</span>
          </span>
        </Link>
        {rows.length > 0 && newButton}
      </PageHeader>

      {rows.length > MANY && (
        <div className="relative mb-3 max-w-sm">
          <Search size={16} className="pointer-events-none absolute inset-y-0 start-3 my-auto text-dim" aria-hidden />
          <Input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={`Search ${rows.length} entries`} aria-label={`Search ${name}`} className="ps-9" />
        </div>
      )}
      {!rows.length ? (
        <div className="rounded-panel border bg-panel">
          <Empty title="Nothing here yet" action={newButton}>
            Every {singular} has a name and the fields you set up. Change those any time.
          </Empty>
        </div>
      ) : shown.length ? (
        <Sortable
          items={shown}
          idOf={(row) => row.id}
          onReorder={(next) =>
            run(() => {
              predict(next);
              return reorderEntries(id, next.map((row) => row.id));
            })
          }
        >
          {list}
        </Sortable>
      ) : (
        <p className="rounded-panel border bg-panel py-10 text-center text-dim">Nothing matches “{query.trim()}”.</p>
      )}
      <NewEntryDialog
        noun={singular}
        label="Name"
        placeholder=""
        open={creating}
        onOpenChange={setCreating}
        create={(title) => createEntry(id, title)}
        path={`/admin/collections/${id}`}
      />
    </>
  );
}

/** Says which pages show the collection, or offers to make one. */
function Whereabouts({ pages, onCreate }: { pages: { id: string; title: string; status: "draft" | "published" }[]; onCreate: () => void }) {
  if (!pages.length) {
    return (
      <>
        Not on any page yet.{" "}
        <button type="button" onClick={onCreate} className="font-medium text-brand-text underline underline-offset-2">
          Make a page for it
        </button>
        , or add a Collection section to one you have.
      </>
    );
  }
  return (
    <>
      Shown on{" "}
      {pages.map((page, i) => (
        <span key={page.id}>
          {i > 0 && (i === pages.length - 1 ? " and " : ", ")}
          <Link href={`/admin/editor/${page.id}`} className="font-medium text-brand-text underline underline-offset-2">
            {page.title}
          </Link>
          {page.status === "draft" && ", which is still a draft"}
        </span>
      ))}
      .
    </>
  );
}
