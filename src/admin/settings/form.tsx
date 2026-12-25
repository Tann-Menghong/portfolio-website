"use client";

import type { ReactNode } from "react";
import { Button } from "@/admin/ui/button";

type Form = { dirty: boolean; busy: boolean; save: () => void; discard: () => void };

/** A settings page: its panels, and a bar for saving that appears once something has changed. */
export function SettingsForm({ form, children }: { form: Form; children: ReactNode }) {
  return (
    <>
      <div className="grid gap-5">{children}</div>
      <div role="status" className="sticky bottom-4 z-10">
        {form.dirty && (
          <div className="pop-in mt-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-panel bg-panel py-2.5 ps-5 pe-2.5 shadow-pop">
            <span className="font-medium">You have unsaved changes</span>
            <span className="ms-auto flex gap-2">
              <Button variant="ghost" disabled={form.busy} onClick={form.discard}>
                Discard
              </Button>
              <Button variant="primary" busy={form.busy} onClick={form.save}>
                Save
              </Button>
            </span>
          </div>
        )}
      </div>
    </>
  );
}
