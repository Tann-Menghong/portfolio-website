"use client";

import { useState } from "react";

/** Whether the "New …" dialog is open. Links ending in ?new arrive with it already open. */
export function useNewDialog(startOpen: boolean): [open: boolean, setOpen: (open: boolean) => void] {
  const [open, setOpen] = useState(startOpen);
  return [
    open,
    (next) => {
      setOpen(next);
      // So reloading doesn't bring back a dialog that was closed.
      if (!next && location.search) window.history.replaceState(null, "", location.pathname);
    },
  ];
}
