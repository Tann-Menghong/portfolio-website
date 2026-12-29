"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/admin/ui/button";
import { Segmented } from "@/admin/ui/form";
import { Empty } from "@/admin/ui/layout";
import { Dialog } from "@/admin/ui/overlay";
import { When } from "@/admin/ui/when";
import { useRun } from "@/admin/use-run";
import type { Design } from "@/lib/content/site";
import { getDesignVersion, getPageVersion, getVersions, type PageDraft, type Version } from "@/server/actions/pages";

type Kind = "page" | "design";

const time = new Intl.DateTimeFormat("en", { weekday: "short", hour: "numeric", minute: "2-digit" });

/** Earlier saves. Loading one puts it in the editor, where it can still be undone before saving. */
export function HistoryDialog({
  open,
  onOpenChange,
  pageId,
  onLoad,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pageId: string;
  onLoad: (version: { page: Omit<PageDraft, "lock"> } | { design: Design }) => void;
}) {
  const [versions, setVersions] = useState<Record<Kind, Version[]> | null>(null);
  const [kind, setKind] = useState<Kind>("page");
  const { busy, run } = useRun();

  useEffect(() => {
    if (open) run(() => getVersions(pageId), setVersions);
  }, [open, pageId, run]);

  function load(id: string) {
    const done = (version: Parameters<typeof onLoad>[0]) => {
      onLoad(version);
      onOpenChange(false);
      toast.success("Earlier version loaded. Save to keep it, or undo to go back.");
    };
    if (kind === "page") run(() => getPageVersion(pageId, id), (page) => done({ page }));
    else run(() => getDesignVersion(id), (design) => done({ design }));
  }

  const list = versions?.[kind];
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="History" description="The last 40 saves are kept.">
      <Segmented
        label="Which history"
        value={kind}
        onChange={(value) => setKind(value as Kind)}
        options={[
          { value: "page", label: "This page" },
          { value: "design", label: "Design, header and footer" },
        ]}
        className="mb-3"
      />
      {!list ? (
        <p className="py-10 text-center text-dim">Loading…</p>
      ) : !list.length ? (
        <Empty title="Nothing here yet">Every time you save, the version before it is kept here.</Empty>
      ) : (
        <ul>
          {list.map((version, i) => (
            <li key={version.id} className="flex min-h-13 items-center justify-between gap-3 border-b py-1.5 last:border-b-0">
              <span>
                <span className="font-medium">
                  <When at={version.at} />
                </span>
                <span className="ms-2 text-sm text-dim">{time.format(version.at)}</span>
              </span>
              {i === 0 ? (
                <span className="pe-3 text-sm text-dim">Last saved</span>
              ) : (
                <Button size="sm" disabled={busy} onClick={() => load(version.id)}>
                  Load
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </Dialog>
  );
}
