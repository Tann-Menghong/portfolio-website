"use client";

import clsx from "clsx";
import { Copy, Ellipsis, Eye, EyeOff, PenLine, Plus, Search, SquareArrowOutUpRight, Trash2 } from "lucide-react";
import { useOptimistic, useState } from "react";
import { NewEntryDialog } from "@/admin/entries/new-entry";
import { Button, IconButton } from "@/admin/ui/button";
import { Input } from "@/admin/ui/form";
import { Badge, Empty, PageHeader } from "@/admin/ui/layout";
import { Menu, useConfirm } from "@/admin/ui/overlay";
import { Row, rowItemClass, rowsClass } from "@/admin/ui/row";
import { When } from "@/admin/ui/when";
import { useNewDialog } from "@/admin/use-new-dialog";
import { useRun } from "@/admin/use-run";
import { postHref } from "@/lib/content/cards";
import { createPost, deletePost, duplicatePost, setPostStatus } from "@/server/actions/posts";

export type PostRow = {
  id: string;
  slug: string;
  title: string;
  tags: string[];
  state: "draft" | "scheduled" | "published";
  /** Milliseconds */
  at: number;
  sample: boolean;
};

export function PostList({ posts, startNew }: { posts: PostRow[]; startNew: boolean }) {
  const [rows, predict] = useOptimistic(posts);
  const [creating, setCreating] = useNewDialog(startNew);
  const [query, setQuery] = useState("");
  const { run } = useRun();
  const confirm = useConfirm();
  const search = query.trim().toLowerCase();
  const shown = rows.filter((row) => !search || `${row.title} ${row.tags.join(" ")}`.toLowerCase().includes(search));
  const newButton = (
    <Button variant="primary" icon={Plus} onClick={() => setCreating(true)}>
      New post
    </Button>
  );

  const setStatus = (row: PostRow, status: "draft" | "published") =>
    run(() => {
      predict(rows.map((other) => (other.id === row.id ? { ...row, state: status } : other)));
      return setPostStatus(row.id, status);
    });

  return (
    <>
      <PageHeader title="Posts">{newButton}</PageHeader>
      {rows.length > 8 && (
        <div className="relative mb-4 max-w-sm">
          <Search size={16} className="pointer-events-none absolute inset-y-0 start-3 my-auto text-dim" aria-hidden />
          <Input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search posts" aria-label="Search posts" className="ps-9" />
        </div>
      )}
      {shown.length ? (
        <ul className={rowsClass}>
          {shown.map((row) => (
            <li key={row.id} className={rowItemClass}>
              <Row
                href={`/admin/posts/${row.id}`}
                title={row.title}
                note={
                  <span className={clsx("block truncate", row.state === "published" && "first-letter:uppercase")}>
                    {row.state !== "draft" && (
                      <>
                        {row.state === "scheduled" && "Goes live "}
                        <When at={row.at} />
                      </>
                    )}
                    {row.state !== "draft" && row.tags.length > 0 && ", "}
                    {row.tags.join(", ")}
                    {row.state === "draft" && !row.tags.length && "Not published yet"}
                  </span>
                }
                badges={
                  (row.sample || row.state !== "published") && (
                    <>
                      {row.sample && <Badge>Sample</Badge>}
                      {row.state === "draft" && <Badge>Draft</Badge>}
                      {row.state === "scheduled" && <Badge tone="brand">Scheduled</Badge>}
                    </>
                  )
                }
              >
                <Menu
                  trigger={<IconButton icon={Ellipsis} label={`More for ${row.title}`} />}
                  items={[
                    { label: "Edit", icon: PenLine, href: `/admin/posts/${row.id}` },
                    row.state === "published"
                      ? { label: "View", icon: SquareArrowOutUpRight, href: postHref(row.slug), newTab: true }
                      : { label: "Preview", icon: SquareArrowOutUpRight, href: `/admin/preview/posts/${row.id}`, newTab: true },
                    { label: "Duplicate", icon: Copy, onSelect: () => run(() => duplicatePost(row.id), "Duplicated. The copy is a draft.") },
                    row.state === "draft"
                      ? { label: "Publish", icon: Eye, onSelect: () => setStatus(row, "published") }
                      : { label: "Unpublish", icon: EyeOff, onSelect: () => setStatus(row, "draft") },
                    "divider",
                    {
                      label: "Delete",
                      icon: Trash2,
                      danger: true,
                      onSelect: async () => {
                        const sure = await confirm({ title: `Delete “${row.title}”?`, body: "This can’t be undone.", action: "Delete post", danger: true });
                        if (sure) run(() => deletePost(row.id), "Post deleted.");
                      },
                    },
                  ]}
                />
              </Row>
            </li>
          ))}
        </ul>
      ) : (
        <div className="rounded-panel border bg-panel">
          {search ? (
            <Empty title="Nothing matches that search" />
          ) : (
            <Empty title="No posts yet" action={newButton}>
              Notes, case studies, things you learned.
            </Empty>
          )}
        </div>
      )}
      <NewEntryDialog noun="post" label="Title" placeholder="What I learned building…" open={creating} onOpenChange={setCreating} create={createPost} path="/admin/posts" />
    </>
  );
}
