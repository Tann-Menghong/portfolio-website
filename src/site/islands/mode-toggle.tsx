"use client";

import { useEffect } from "react";
import { MODE_KEY, recall, remember } from "../remember";

/** The stylesheet decides which colours show, so this never disagrees with the page. */
export function ModeToggle({ label }: { label: string }) {
  useEffect(() => {
    // Error pages are drawn in the browser, where the script in <head> never ran.
    const mode = recall(MODE_KEY);
    if (mode) document.documentElement.dataset.mode = mode;
  }, []);

  function toggle() {
    const root = document.documentElement;
    const dark = getComputedStyle(root).colorScheme.includes("dark");
    root.dataset.mode = dark ? "light" : "dark";
    remember(MODE_KEY, root.dataset.mode);
  }

  return (
    <button type="button" className="mode-toggle" onClick={toggle} aria-label={label} title={label}>
      <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
        <circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" strokeWidth="2" />
        <path d="M10 3a7 7 0 0 1 0 14Z" fill="currentColor" />
      </svg>
    </button>
  );
}
