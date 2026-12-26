"use client";

import { useState, type ReactNode } from "react";

/** Keeps something from another site away from the page until a visitor asks for it. */
export function AskFirst({ label, art, children }: { label: string; art: ReactNode; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  if (open) return children;
  return (
    <div className="ask-first">
      {art}
      <button type="button" className="btn" onClick={() => setOpen(true)}>
        {label}
      </button>
    </div>
  );
}
