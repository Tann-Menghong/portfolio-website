"use client";

import { useState } from "react";

/** Shows and hides list items already on the page, so filtering is instant and works offline. */
export function TagFilter({ target, all, tags }: { target: string; all: string; tags: string[] }) {
  const [active, setActive] = useState<string | null>(null);

  function choose(tag: string | null) {
    setActive(tag);
    document.querySelectorAll<HTMLElement>(`#${CSS.escape(target)} > [data-tags]`).forEach((item) => {
      const own: string[] = JSON.parse(item.dataset.tags ?? "[]");
      item.hidden = tag !== null && !own.includes(tag);
    });
  }

  return (
    <div className="filter" role="group" aria-label={all}>
      {[null, ...tags].map((tag) => (
        <button key={tag ?? ""} type="button" aria-pressed={active === tag} aria-controls={target} onClick={() => choose(tag)}>
          {tag ?? all}
        </button>
      ))}
    </div>
  );
}
