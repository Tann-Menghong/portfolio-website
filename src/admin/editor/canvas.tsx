"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Catalog } from "@/lib/content/cards";
import type { Section } from "@/lib/content/sections";
import type { Site } from "@/lib/content/site";
import { artPairs, themeAttributes } from "@/lib/theme/css";
import type { RenderContext } from "@/site/context";
import { SiteFrame } from "@/site/frame/frame";
import { ThemeStyles } from "@/site/frame/styles";
import { PageSections } from "@/site/sections";
import { findTarget, Overlay } from "./overlay";
import { FOOTER, HEADER, listen, send, shortcut, type FromCanvas, type Target, type ToCanvas } from "./protocol";

type View = Extract<ToCanvas, { type: "view" }>;
type Content = { sections: Section[]; site: Site; catalog: Catalog };

const post = (message: FromCanvas) => send(window.parent, message);

/** Keeps the same object for sections that didn't change, so React can skip them. */
function reuse(previous: Section[], next: Section[]): Section[] {
  const known = new Map(previous.map((section) => [section.id, section]));
  return next.map((section) => {
    const old = known.get(section.id);
    return old && JSON.stringify(old) === JSON.stringify(section) ? old : section;
  });
}

function targetOf(element: Element): Target | null {
  const part = element.closest<HTMLElement>("[data-part]")?.dataset.part;
  if (part) return part === "header" ? HEADER : FOOTER;
  return element.closest<HTMLElement>("[data-section]")?.dataset.section ?? null;
}

/** The live page inside the editor. It shows whatever the editor sends and reports clicks back. */
export function Canvas() {
  const [content, setContent] = useState<Content | null>(null);
  const [view, setView] = useState<View | null>(null);
  const [hovered, setHovered] = useState<Target | null>(null);
  const [scroll, setScroll] = useState<{ target: Target } | null>(null);
  const overlay = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stop = listen<ToCanvas>(
      () => window.parent,
      (message) => {
        if (message.type === "view") return setView(message);
        if (message.type === "scroll") return setScroll({ target: message.target });
        setContent((old) => {
          const site = message.site ?? old?.site;
          const catalog = message.catalog ?? old?.catalog;
          return site && catalog ? { site, catalog, sections: reuse(old?.sections ?? [], message.sections) } : old;
        });
      },
    );
    post({ type: "ready" });
    return stop;
  }, []);

  // Clicks choose what to edit instead of following links or sending forms.
  useEffect(() => {
    const isOverlay = (event: Event) => overlay.current !== null && event.composedPath().includes(overlay.current);

    const onClick = (event: MouseEvent) => {
      if (isOverlay(event) || !(event.target instanceof Element)) return;
      const element = event.target;
      // Answers still open and close, so their text can be reached.
      if (!element.closest("summary")) event.preventDefault();
      event.stopPropagation();
      const target = targetOf(element);
      if (!target) return;
      const field = element.closest<HTMLElement>("[data-field]");
      const item = element.closest<HTMLElement>("[data-item]");
      const inside = target !== HEADER && target !== FOOTER;
      post({
        type: "select",
        target,
        ...(inside && field ? { field: field.dataset.field } : {}),
        ...(inside && item ? { item: item.dataset.item, field: field?.dataset.field ?? item.dataset.field } : {}),
      });
    };
    const onOver = (event: PointerEvent) => {
      if (event.pointerType === "touch" || isOverlay(event)) return;
      setHovered(event.target instanceof Element ? targetOf(event.target) : null);
    };
    const onLeave = () => setHovered(null);
    const onKey = (event: KeyboardEvent) => {
      const key = shortcut(event);
      if (!key) return;
      event.preventDefault();
      post({ type: "key", key });
    };
    const swallow = (event: Event) => event.preventDefault();

    window.addEventListener("click", onClick, true);
    window.addEventListener("submit", swallow, true);
    window.addEventListener("pointerover", onOver, true);
    document.documentElement.addEventListener("pointerleave", onLeave);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("click", onClick, true);
      window.removeEventListener("submit", swallow, true);
      window.removeEventListener("pointerover", onOver, true);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  const site = content?.site;
  const catalog = content?.catalog;
  const mode = view?.mode ?? "light";

  useLayoutEffect(() => {
    if (!site) return;
    const root = document.documentElement;
    for (const [name, value] of Object.entries(themeAttributes(site.theme))) root.setAttribute(name, value);
    root.dataset.mode = mode;
    // Entrance effects would replay on every edit.
    root.dataset.motion = "none";
  }, [site, mode]);

  // Runs after the message before it has been drawn, so a section that was just added is there.
  useEffect(() => {
    const element = scroll && findTarget(scroll.target);
    if (!element) return;
    const { top, bottom } = element.getBoundingClientRect();
    if (top >= 0 && bottom <= window.innerHeight) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: window.scrollY + top - 90, behavior: reduced ? "auto" : "smooth" });
  }, [scroll]);

  const ctx = useMemo<RenderContext | null>(
    () => (site && catalog ? { site, catalog, pairs: artPairs(site.theme), preview: true } : null),
    [site, catalog],
  );

  if (!content || !ctx) return null;
  return (
    <>
      <ThemeStyles theme={content.site.theme} />
      <SiteFrame ctx={ctx}>
        <PageSections sections={content.sections} ctx={ctx} />
      </SiteFrame>
      <Overlay
        ref={overlay}
        sections={content.sections}
        selected={view?.selected ?? null}
        hovered={hovered}
        scale={view?.scale ?? 1}
        content={content}
        onCommand={(command, id) => post({ type: "command", command, id })}
      />
    </>
  );
}
