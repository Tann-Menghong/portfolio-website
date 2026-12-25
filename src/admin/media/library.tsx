"use client";

import { ListChecks, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/admin/ui/button";
import { useConfirm } from "@/admin/ui/overlay";
import { useRun } from "@/admin/use-run";
import { countUses, deleteMedia } from "@/server/actions/media";
import { MediaBrowser } from "./browser";
import { FileDetails } from "./details";
import { dropMedia, useMedia } from "./store";

const files = (count: number) => (count === 1 ? "1 file" : `${count} files`);

/** Everything uploaded so far. A click opens a file's details, or ticks it while selecting. */
export function MediaLibrary() {
  const { items } = useMedia();
  const [openId, setOpenId] = useState<string | null>(null);
  const [selecting, setSelecting] = useState(false);
  const [chosen, setChosen] = useState<string[]>([]);
  const { busy, run } = useRun();
  const confirm = useConfirm();
  const open = items?.find((item) => item.id === openId);

  function stop() {
    setSelecting(false);
    setChosen([]);
  }

  const removeChosen = () =>
    run(async () => {
      const used = await countUses(chosen);
      if (!used.ok) return used;
      const sure = await confirm({
        title: `Delete ${files(chosen.length)}?`,
        body: used.data
          ? `${used.data === chosen.length ? (used.data === 1 ? "It’s" : "They’re all") : `${used.data} of them ${used.data === 1 ? "is" : "are"}`} still on your site and would leave an empty space there.`
          : "This can’t be undone.",
        action: `Delete ${files(chosen.length)}`,
        danger: true,
      });
      if (!sure) return { ok: true as const, data: null };
      const result = await deleteMedia(chosen);
      if (result.ok) {
        dropMedia(chosen);
        stop();
        toast.success(`${files(chosen.length)} deleted.`);
      }
      return result;
    });

  return (
    <>
      <MediaBrowser
        selected={chosen}
        onSelect={(item) => {
          if (!selecting) setOpenId(item.id);
          else setChosen((list) => (list.includes(item.id) ? list.filter((id) => id !== item.id) : [...list, item.id]));
        }}
        toolbar={
          selecting ? (
            <>
              <Button variant="danger" icon={Trash2} disabled={!chosen.length} busy={busy} onClick={removeChosen}>
                {chosen.length ? `Delete ${chosen.length}` : "Delete"}
              </Button>
              <Button onClick={stop}>Done</Button>
            </>
          ) : (
            Boolean(items?.length) && (
              <Button icon={ListChecks} onClick={() => setSelecting(true)}>
                Select
              </Button>
            )
          )
        }
      />
      {open && <FileDetails key={open.id} item={open} onClose={() => setOpenId(null)} />}
    </>
  );
}
