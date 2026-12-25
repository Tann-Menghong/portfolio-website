"use client";

import { useCallback, useTransition } from "react";
import { unstable_rethrow } from "next/navigation";
import { toast } from "sonner";
import type { Result } from "@/server/auth";

/** Runs a server action, says so if it fails, and reports whether one is still going. */
export function useRun() {
  const [busy, start] = useTransition();
  const run = useCallback(<T,>(work: () => Promise<Result<T>>, done?: string | ((data: T) => void)) => {
    start(async () => {
      try {
        const result = await work();
        // A redirect ends the action without a result.
        if (!result) return;
        if (!result.ok) toast.error(result.error);
        else if (typeof done === "string") toast.success(done);
        // Still part of the same transition, so a button stays busy until the next page is there.
        else start(() => done?.(result.data));
      } catch (error) {
        unstable_rethrow(error);
        toast.error("Couldn’t reach the server. Check your connection and try again.");
      }
    });
  }, []);
  return { busy, run };
}
