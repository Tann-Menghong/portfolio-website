"use client";

import { Copy, Ellipsis, Eye, EyeOff, House, List, ListX, PenLine, Plus, SquareArrowOutUpRight, Trash2 } from "lucide-react";
import { useOptimistic } from "react";
import { LockBadge } from "@/admin/fields/lock";
import { Button, IconButton } from "@/admin/ui/button";
import { Badge, PageHeader } from "@/admin/ui/layout";
import { Menu, useConfirm } from "@/admin/ui/overlay";
import { Row, rowItemClass, rowsClass } from "@/admin/ui/row";
import { When } from "@/admin/ui/when";
import { useNewDialog } from "@/admin/use-new-dialog";
import { useRun } from "@/admin/use-run";
import { deletePage, duplicatePage, makeHomePage, setPageStatus, showInMenu } from "@/server/actions/pages";
import { NewPageDialog } from "./new-page";

export type PageRow = {
  id: string;
  slug: string;
  title: string;
  status: "draft" | "published";
  lock: string;
  inMenu: boolean;
  /** Milliseconds */
  updatedAt: number;
};

export function PageList({ pages, startNew }: { pages: PageRow[]; startNew: boolean }) {
  const [rows, predict] = useOptimistic(pages);
  const [creating, setCreating] = useNewDialog(startNew);
  const { run } = useRun();
  const confirm = useConfirm();

  const change = (id: string, next: Partial<PageRow>) => predict(rows.map((row) => (row.id === id ? { ...row, ...next } : row)));

  return (
    <>
      <PageHeader title="Pages">
        <Button variant="primary" icon={Plus} onClick={() => setCreating(true)}>
          New page
        </Button>
      </PageHeader>
      <ul className={rowsClass}>
        {rows.map((row) => {
          const home = row.slug === "";
          const isPublic = row.status === "published";
          const state = home ? <Badge tone="brand">Home</Badge> : !isPublic ? <Badge>Draft</Badge> : !row.inMenu ? <Badge>Not in menu</Badge> : null;
          return (
            <li key={row.id} className={rowItemClass}>
              <Row
                href={`/admin/editor/${row.id}`}
                title={row.title}
                note={`/${row.slug}`}
                badges={
                  (row.lock || state) && (
                    <>
                      {row.lock && <LockBadge />}
                      {state}
                    </>
                  )
                }
              >
                <span className="w-24 text-end text-sm text-dim max-sm:hidden">
                  <When at={row.updatedAt} />
                </span>
                <Menu
                  trigger={<IconButton icon={Ellipsis} label={`More for ${row.title}`} />}
                  items={[
                    { label: "Edit", icon: PenLine, href: `/admin/editor/${row.id}` },
                    isPublic && { label: "View", icon: SquareArrowOutUpRight, href: `/${row.slug}`, newTab: true },
                    { label: "Duplicate", icon: Copy, onSelect: () => run(() => duplicatePage(row.id), "Duplicated. The copy is a draft.") },
                    row.inMenu
                      ? { label: "Take out of the menu", icon: ListX, onSelect: () => run(() => (change(row.id, { inMenu: false }), showInMenu(row.id, false))) }
                      : { label: "Show in the menu", icon: List, onSelect: () => run(() => (change(row.id, { inMenu: true }), showInMenu(row.id, true))) },
                    !home && {
                      label: "Make it the home page",
                      icon: House,
                      onSelect: async () => {
                        const current = rows.find((other) => other.slug === "");
                        const sure = await confirm({
                          title: `Make “${row.title}” the home page?`,
                          body: `Visitors will land on it first.${current ? ` “${current.title}” keeps its content and moves to its own address.` : ""}`,
                          action: "Make it the home page",
                        });
                        if (sure) run(() => makeHomePage(row.id), `“${row.title}” is the home page now.`);
                      },
                    },
                    !home &&
                      (isPublic
                        ? { label: "Unpublish", icon: EyeOff, onSelect: () => run(() => (change(row.id, { status: "draft" }), setPageStatus(row.id, "draft"))) }
                        : { label: "Publish", icon: Eye, onSelect: () => run(() => (change(row.id, { status: "published" }), setPageStatus(row.id, "published"))) }),
                    !home && "divider",
                    !home && {
                      label: "Delete",
                      icon: Trash2,
                      danger: true,
                      onSelect: async () => {
                        const sure = await confirm({
                          title: `Delete “${row.title}”?`,
                          body: row.inMenu ? "Its link in the menu goes too. This can’t be undone." : "This can’t be undone.",
                          action: "Delete page",
                          danger: true,
                        });
                        if (sure) run(() => deletePage(row.id), "Page deleted.");
                      },
                    },
                  ]}
                />
              </Row>
            </li>
          );
        })}
      </ul>
      <NewPageDialog open={creating} onOpenChange={setCreating} />
    </>
  );
}
