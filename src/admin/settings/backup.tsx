"use client";

import { Download, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { loadMedia } from "@/admin/media/store";
import { Button, buttonClass } from "@/admin/ui/button";
import { Panel } from "@/admin/ui/layout";
import { useConfirm } from "@/admin/ui/overlay";
import type { Restored } from "@/lib/backup";
import { openBackup, restoreBackup } from "./restore";

const count = (n: number, one: string) => `${n} ${n === 1 ? one : `${one}s`}`;
const inWords = ({ pages, projects, posts, collections }: Restored) =>
  // British English leaves out the comma before "and", like the rest of the admin.
  new Intl.ListFormat("en-GB").format([count(pages, "page"), count(projects, "project"), count(posts, "post"), ...(collections ? [count(collections, "collection")] : [])]);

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
      const { pages, projects, posts, collections } = backup.content;
      const has = inWords({ pages: pages.length, projects: projects.length, posts: posts.length, collections: collections.length });
      const made = new Intl.DateTimeFormat("en", { dateStyle: "long", timeStyle: "short" }).format(backup.exportedAt);
      const sure = await confirm({
        title: "Replace your site with this backup?",
        body: `It was made on ${made} and has ${has}. They replace everything on your site now, design and settings included. Your messages, your files and your sign-in stay.`,
        action: "Replace my site",
        danger: true,
      });
      if (!sure) return;
      setProgress({ done: 0, total: backup.files });
      const restored = await restoreBackup(file, backup, (done) => setProgress({ done, total: backup.files }));
      void loadMedia();
      router.refresh();
      toast.success(`Restored ${inWords(restored)}.`);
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
          One file with your pages, projects, posts, collections, design, settings and media. Messages, visitor counts and your sign-in aren’t in it. Keep it somewhere
          private: drafts are in it too, and so is everything behind a password.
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
