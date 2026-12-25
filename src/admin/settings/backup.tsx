"use client";

import { Download, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { loadMedia } from "@/admin/media/store";
import { Button, buttonClass } from "@/admin/ui/button";
import { Panel } from "@/admin/ui/layout";
import { useConfirm } from "@/admin/ui/overlay";
import { openBackup, restoreBackup } from "./restore";

const count = (n: number, one: string) => `${n} ${n === 1 ? one : `${one}s`}`;

export function BackupSettings() {
  const input = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const confirm = useConfirm();
  const router = useRouter();
  const working = progress !== null;

  // Leaving halfway would stop the restore.
  useEffect(() => {
    if (!working) return;
    const stay = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", stay);
    return () => window.removeEventListener("beforeunload", stay);
  }, [working]);

  async function restore(file: File) {
    setProgress({ done: 0, total: 0 });
    try {
      const backup = await openBackup(file);
      const { pages, projects, posts } = backup.content;
      const made = new Intl.DateTimeFormat("en", { dateStyle: "long", timeStyle: "short" }).format(backup.exportedAt);
      const sure = await confirm({
        title: "Replace your site with this backup?",
        body: `It was made on ${made} and has ${count(pages.length, "page")}, ${count(projects.length, "project")} and ${count(posts.length, "post")}. They replace everything on your site now, design and settings included. Your messages, your files and your sign-in stay.`,
        action: "Replace my site",
        danger: true,
      });
      if (!sure) return;
      setProgress({ done: 0, total: backup.files });
      const restored = await restoreBackup(file, backup, (done) => setProgress({ done, total: backup.files }));
      void loadMedia();
      router.refresh();
      toast.success(`Restored ${count(restored.pages, "page")}, ${count(restored.projects, "project")} and ${count(restored.posts, "post")}.`);
      if (restored.skipped) {
        toast.error(`${count(restored.skipped, "file")} ${restored.skipped === 1 ? "was" : "were"} too large for this server. Upload ${restored.skipped === 1 ? "it" : "them"} again in a smaller size.`);
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "The backup couldn’t be restored.");
    } finally {
      setProgress(null);
    }
  }

  return (
    <div className="grid gap-5">
      <Panel title="Download a backup">
        <p className="max-w-prose text-dim">
          One file with your pages, projects, posts, design, settings and media. Messages, visitor counts and your password aren’t in it.
        </p>
        <a href="/api/backup" download className={buttonClass({ variant: "primary" }, "mt-4")}>
          <Download size={16} aria-hidden /> Download backup
        </a>
      </Panel>

      <Panel title="Restore a backup">
        <p className="max-w-prose text-dim">Puts everything back the way it was when the backup was made. It also works for moving your site to another server.</p>
        <Button icon={Upload} busy={working} onClick={() => input.current?.click()} className="mt-4">
          {!progress ? "Choose a backup" : progress.total ? `Restoring files, ${Math.min(progress.done + 1, progress.total)} of ${progress.total}` : "Reading the backup"}
        </Button>
        <input
          ref={input}
          type="file"
          accept=".backup"
          className="hidden"
          aria-label="Backup file"
          onChange={(event) => {
            const [file] = event.target.files ?? [];
            event.target.value = "";
            if (file) void restore(file);
          }}
        />
      </Panel>
    </div>
  );
}
