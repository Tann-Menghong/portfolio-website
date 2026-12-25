"use client";

import { Trash2 } from "lucide-react";
import { Button } from "@/admin/ui/button";
import { useConfirm } from "@/admin/ui/overlay";
import { useRun } from "@/admin/use-run";
import { removeSamples } from "@/server/actions/settings";

const count = (n: number, noun: string) => `${n} sample ${noun}${n === 1 ? "" : "s"}`;

export function Samples({ projects, posts }: { projects: number; posts: number }) {
  const { busy, run } = useRun();
  const confirm = useConfirm();
  const what = [projects && count(projects, "project"), posts && count(posts, "post")].filter(Boolean).join(" and ");

  async function remove() {
    const sure = await confirm({
      title: "Remove the samples?",
      body: `This deletes ${what}. Anything you’ve edited stays.`,
      action: "Remove samples",
      danger: true,
    });
    if (sure) run(removeSamples, "Samples removed.");
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-panel border border-line-strong bg-panel px-5 py-4">
      <p className="max-w-prose">
        Your site shows <strong className="font-semibold">{what}</strong> so you can see how things look. Edit one to make it yours, or remove them all.
      </p>
      <Button icon={Trash2} busy={busy} onClick={remove}>
        Remove samples
      </Button>
    </div>
  );
}
