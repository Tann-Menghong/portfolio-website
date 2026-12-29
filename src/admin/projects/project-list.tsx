"use client";

import { Copy, Ellipsis, Eye, EyeOff, PenLine, Plus, SquareArrowOutUpRight, Star, Trash2 } from "lucide-react";
import { useOptimistic, type ReactNode } from "react";
import { NewEntryDialog } from "@/admin/entries/new-entry";
import { LockBadge } from "@/admin/fields/lock";
import { Button, IconButton } from "@/admin/ui/button";
import { Badge, Empty, PageHeader } from "@/admin/ui/layout";
import { Menu, useConfirm } from "@/admin/ui/overlay";
import { Row, rowItemClass, rowsClass } from "@/admin/ui/row";
import { DragHandle, Sortable, SortableItem } from "@/admin/ui/sortable";
import { useNewDialog } from "@/admin/use-new-dialog";
import { useRun } from "@/admin/use-run";
import { projectHref } from "@/lib/content/cards";
import { createProject, deleteProject, duplicateProject, reorderProjects, setProject } from "@/server/actions/projects";

export type ProjectRow = {
  id: string;
  slug: string;
  title: string;
  tags: string[];
  year: string;
  featured: boolean;
  status: "draft" | "published";
  lock: string;
  sample: boolean;
  picture: ReactNode;
};

export function ProjectList({ projects, startNew }: { projects: ProjectRow[]; startNew: boolean }) {
  const [rows, predict] = useOptimistic(projects);
  const [creating, setCreating] = useNewDialog(startNew);
  const { run } = useRun();
  const confirm = useConfirm();
  const newButton = (
    <Button variant="primary" icon={Plus} onClick={() => setCreating(true)}>
      New project
    </Button>
  );

  const change = (id: string, next: { status?: "draft" | "published"; featured?: boolean }) =>
    run(() => {
      predict(rows.map((row) => (row.id === id ? { ...row, ...next } : row)));
      return setProject(id, next);
    });

  return (
    <>
      <PageHeader title="Projects" note={rows.length > 1 ? "Drag to change the order they appear in." : undefined}>
        {newButton}
      </PageHeader>
      {rows.length ? (
        <Sortable
          items={rows}
          idOf={(row) => row.id}
          onReorder={(next) =>
            run(() => {
              predict(next);
              return reorderProjects(next.map((row) => row.id));
            })
          }
        >
          <ul className={rowsClass}>
            {rows.map((row) => {
              const isPublic = row.status === "published";
              return (
                <SortableItem key={row.id} id={row.id} className={rowItemClass}>
                  {(handle) => (
                    <Row
                      href={`/admin/projects/${row.id}`}
                      title={row.title}
                      note={[row.year, ...row.tags].filter(Boolean).join(", ")}
                      handle={<DragHandle {...handle} label={`Move ${row.title}`} />}
                      picture={row.picture}
                      badges={
                        (row.sample || !isPublic || row.lock) && (
                          <>
                            {row.lock && <LockBadge />}
                            {row.sample && <Badge>Sample</Badge>}
                            {!isPublic && <Badge>Draft</Badge>}
                          </>
                        )
                      }
                    >
                      <IconButton
                        icon={Star}
                        label={row.featured ? `Stop featuring ${row.title}` : `Feature ${row.title}`}
                        aria-pressed={row.featured}
                        onClick={() => change(row.id, { featured: !row.featured })}
                        className={row.featured ? "[&>svg]:fill-current" : undefined}
                      />
                      <Menu
                        trigger={<IconButton icon={Ellipsis} label={`More for ${row.title}`} />}
                        items={[
                          { label: "Edit", icon: PenLine, href: `/admin/projects/${row.id}` },
                          isPublic
                            ? { label: "View", icon: SquareArrowOutUpRight, href: projectHref(row.slug), newTab: true }
                            : { label: "Preview", icon: SquareArrowOutUpRight, href: `/admin/preview/projects/${row.id}`, newTab: true },
                          { label: "Duplicate", icon: Copy, onSelect: () => run(() => duplicateProject(row.id), "Duplicated. The copy is a draft.") },
                          isPublic
                            ? { label: "Unpublish", icon: EyeOff, onSelect: () => change(row.id, { status: "draft" }) }
                            : { label: "Publish", icon: Eye, onSelect: () => change(row.id, { status: "published" }) },
                          "divider",
                          {
                            label: "Delete",
                            icon: Trash2,
                            danger: true,
                            onSelect: async () => {
                              const sure = await confirm({ title: `Delete “${row.title}”?`, body: "This can’t be undone.", action: "Delete project", danger: true });
                              if (sure) run(() => deleteProject(row.id), "Project deleted.");
                            },
                          },
                        ]}
                      />
                    </Row>
                  )}
                </SortableItem>
              );
            })}
          </ul>
        </Sortable>
      ) : (
        <div className="rounded-panel border bg-panel">
          <Empty title="No projects yet" action={newButton}>
            Add the work you’d like to be asked about.
          </Empty>
        </div>
      )}
      <NewEntryDialog
        noun="project"
        label="Name"
        placeholder="Harbour booking app"
        open={creating}
        onOpenChange={setCreating}
        create={createProject}
        path="/admin/projects"
      />
    </>
  );
}
