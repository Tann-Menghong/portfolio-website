"use client";

import { unstable_rethrow } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { useConfirm } from "@/admin/ui/overlay";
import { useSaveKey } from "@/admin/use-save-key";
import { useUnsaved } from "@/admin/use-unsaved";
import type { Result } from "@/server/auth";

type Basics = { title: string; slug: string; status: "draft" | "published" };
/** What the server decided while saving, such as a tidied address. */
type Saved<D> = { at: number } & Partial<D>;

/** The state of a project or post form: what's typed, what's stored, and getting one into the other. */
export function useEntry<D extends Basics>({
  initial,
  readAt,
  send,
}: {
  initial: D;
  /** When the server read this copy, in its own clock. */
  readAt: number;
  send: (input: { draft: D; base: number; force: boolean }) => Promise<Result<Saved<D>>>;
}) {
  const [draft, setDraft] = useState(initial);
  const [stored, setStored] = useState(initial);
  const [busy, start] = useTransition();
  const base = useRef(readAt);
  const confirm = useConfirm();
  const dirty = draft !== stored;
  useUnsaved(dirty);

  function save(change: Partial<D> = {}, { force = false, done, failed }: { force?: boolean; done?: () => void; failed?: () => void } = {}) {
    const sent = { ...draft, ...change };
    start(async () => {
      try {
        const result = await send({ draft: sent, base: base.current, force });
        if (result.ok) {
          const { at, ...decided } = result.data;
          base.current = at;
          const next = { ...sent, ...decided } as D;
          setStored(next);
          // Anything typed while this was on its way stays, and still counts as unsaved.
          setDraft((current) => (current === draft ? next : { ...current, ...change, ...decided }));
          done?.();
          return;
        }
        failed?.();
        if (result.code === "conflict") {
          const mine = await confirm({
            title: "Replace the newer version?",
            body: `${result.error} Saving yours replaces that version for good.`,
            action: "Save mine",
            danger: true,
          });
          if (mine) save(change, { force: true, done });
        } else {
          toast.error(result.error);
        }
      } catch (error) {
        unstable_rethrow(error);
        failed?.();
        toast.error("Couldn’t reach the server, so nothing was saved. Check your connection and try again.");
      }
    });
  }

  useSaveKey(() => {
    if (dirty && !busy) save();
  });

  const set = (change: Partial<D>) => setDraft((current) => ({ ...current, ...change }));
  return { draft, stored, dirty, busy, set, save };
}
