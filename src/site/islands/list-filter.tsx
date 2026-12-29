"use client";

import { useState } from "react";

/** Case and accents make no difference to what someone is looking for. */
const fold = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/**
 * Shows and hides list items that are already on the page, so it's instant and works offline.
 * Every item carries its own tags in `data-tags`; a search looks through the words it shows.
 */
export function ListFilter({
  target,
  tags,
  search = false,
  labels,
}: {
  /** The id of the list. */
  target: string;
  tags: string[];
  search?: boolean;
  labels: { all: string; search: string; none: string };
}) {
  const [tag, setTag] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [none, setNone] = useState(false);

  function show(nextTag: string | null, nextQuery: string) {
    setTag(nextTag);
    setQuery(nextQuery);
    const words = fold(nextQuery).split(/\s+/).filter(Boolean);
    let shown = 0;
    document.querySelectorAll<HTMLElement>(`#${CSS.escape(target)} [data-tags]`).forEach((item) => {
      const own: string[] = JSON.parse(item.dataset.tags ?? "[]");
      const text = words.length ? fold(item.textContent ?? "") : "";
      item.hidden = (nextTag !== null && !own.includes(nextTag)) || !words.every((word) => text.includes(word));
      if (!item.hidden) shown++;
    });
    setNone(shown === 0);
  }

  return (
    <>
      <div className="list-tools">
        {tags.length > 1 && (
          <div className="filter" role="group" aria-label={labels.all}>
            {[null, ...tags].map((choice) => (
              <button key={choice ?? ""} type="button" aria-pressed={tag === choice} aria-controls={target} onClick={() => show(choice, query)}>
                {choice ?? labels.all}
              </button>
            ))}
          </div>
        )}
        {search && (
          <input
            type="search"
            className="list-search"
            value={query}
            onChange={(event) => show(tag, event.target.value)}
            placeholder={labels.search}
            aria-label={labels.search}
            aria-controls={target}
          />
        )}
      </div>
      <p className="empty" role="status">
        {none && labels.none}
      </p>
    </>
  );
}
