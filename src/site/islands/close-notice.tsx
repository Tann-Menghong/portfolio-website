"use client";

import { useEffect } from "react";
import { NOTICE_KEY, recall, remember } from "../remember";

/** Closing hides this one announcement for good. The stylesheet does the hiding. */
export function CloseNotice({ id, label }: { id: string; label: string }) {
  useEffect(() => {
    const closed = recall(NOTICE_KEY);
    if (closed) document.documentElement.dataset.notice = closed;
  }, []);

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={() => {
        document.documentElement.dataset.notice = id;
        remember(NOTICE_KEY, id);
      }}
    >
      <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
        <path d="m5 5 10 10M15 5 5 15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    </button>
  );
}
