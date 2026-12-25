"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";

const never = () => () => {};

/**
 * HTML exactly as written. Browsers only run scripts that arrive with the page, so
 * after moving between pages inside the site they have to be started by hand.
 */
export function RawHtml({ html, inert }: { html: string; inert?: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const cameWithPage = useRef(useSyncExternalStore(never, () => false, () => true));

  useEffect(() => {
    if (cameWithPage.current || inert) return;
    root.current?.querySelectorAll("script").forEach((idle) => {
      const script = document.createElement("script");
      for (const { name, value } of idle.attributes) script.setAttribute(name, value);
      script.textContent = idle.textContent;
      idle.replaceWith(script);
    });
  }, [html, inert]);

  // Scripts inside may already have changed this element by the time React looks at it.
  return <div ref={root} className="custom-html" dangerouslySetInnerHTML={{ __html: html }} suppressHydrationWarning />;
}
