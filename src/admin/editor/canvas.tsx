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
import { FOOTER, HEADER, listen, send, shortcut, type FromCanvas, type Place, type Target, type ToCanvas } from "./protocol";
import { openTextBox, type TextBox } from "./text-box";
import { describeWords, readWords, writeWords } from "./words";

type View = Extract<ToCanvas, { type: "view" }>;
type Content = { sections: Section[]; site: Site; catalog: Catalog };
/** `held` is what the page showed when the text box opened. React keeps seeing it, so it leaves the box alone. */
type Typing = { place: Place; box: TextBox; held: string; last: string; sent: string[] };

const post = (message: FromCanvas) => send(window.parent, message);

/** Keeps the old object when nothing in it changed, so React can skip what depends on it. */
const same = <T,>(old: T | undefined, next: T): T => (old !== undefined && JSON.stringify(old) === JSON.stringify(next) ? old : next);

function reuse(old: Content | null, next: Content): Content {
  if (!old) return next;
  const known = new Map(old.sections.map((section) => [section.id, section]));
  return {
    site: same(old.site, next.site),
    catalog: same(old.catalog, next.catalog),
    sections: next.sections.map((section) => same(known.get(section.id), section)),
  };
}

function targetOf(element: Element): Target | null {
  const part = element.closest<HTMLElement>("[data-part]")?.dataset.part;
  if (part) return part === "header" ? HEADER : FOOTER;
  return element.closest<HTMLElement>("[data-section]")?.dataset.section ?? null;
}

function placeOf(element: HTMLElement): Place | null {
  const target = targetOf(element);
  const entry = element.closest<HTMLElement>("[data-item]");
  const field = (entry ?? element).dataset.field;
  const path = element.dataset.words;
  return target && field && path ? { target, field, path, ...(entry ? { item: entry.dataset.item } : {}) } : null;
}

/** Shows which words can be changed on the spot. Sizes grow as the preview shrinks. */
const TYPING_CSS = `
[data-words] { cursor: text; }
@media (hover: hover) { [data-words]:not([data-typing]):hover { outline: calc(var(--px) * 1.5) dashed #2b4bf2; outline-offset: calc(var(--px) * 4); } }
[data-typing] { outline: calc(var(--px) * 2) solid #2b4bf2 !important; outline-offset: calc(var(--px) * 4); border-radius: 1px; white-space-collapse: preserve; user-select: text; -webkit-user-select: text; cursor: text; }
[data-typing][data-empty]::before { content: attr(data-typing); opacity: .55; pointer-events: none; }
[data-typing][data-empty] br { display: none; }
`;

/** The live page inside the editor. It shows whatever the editor sends, and reports clicks and typing back. */
export function Canvas() {
  const [content, setContent] = useState<Content | null>(null);
  const [view, setView] = useState<View | null>(null);
  const [hovered, setHovered] = useState<Target | null>(null);
  const [scroll, setScroll] = useState<{ target: Target } | null>(null);
  /** From the first letter until the pointer moves again. */
  const [writing, setWriting] = useState(false);
  const overlay = useRef<HTMLDivElement>(null);
  const typing = useRef<Typing | null>(null);

  useEffect(() => {
    /** What the editor holds, as far as this side knows. */
    let latest: Content | null = null;

    const draw = () => {
      const open = typing.current;
      const next = latest && open ? writeWords(latest, open.place, open.held) : latest;
      if (next) setContent((old) => reuse(old, next));
    };

    function start(element: HTMLElement, at?: { x: number; y: number }): Place | null {
      const place = placeOf(element);
      const text = latest && place && readWords(latest, place);
      const about = latest && place && describeWords(latest, place);
      if (!place || typeof text !== "string" || !about) return null;
      const box = openTextBox(element, {
        ...about,
        text,
        at,
        onInput: (value) => {
          const open = typing.current;
          if (!open || value === open.last) return;
          open.last = value;
          open.sent.push(value);
          setWriting(true);
          post({ type: "words", place, value });
        },
        onDone: (step) => {
          const all = [...document.querySelectorAll<HTMLElement>("[data-words]")].filter((other) => other.offsetParent && !other.closest("[aria-hidden=true]"));
          const next = step && all[all.indexOf(element) + step];
          finish();
          if (next) edit(next);
        },
      });
      typing.current = { place, box, held: text, last: text, sent: [] };
      return place;
    }

    /** Opens a text for typing, and its form beside the page. */
    function edit(element: HTMLElement, at?: { x: number; y: number }): boolean {
      const place = start(element, at);
      if (place) post({ type: "select", target: place.target, field: place.field, item: place.item, typing: true });
      return place !== null;
    }

    function finish() {
      const open = typing.current;
      if (!open) return;
      typing.current = null;
      const { place, box, held, last } = open;
      const typed = box.text();
      const value = typed === held ? held : typed.trim();
      box.close();
      setWriting(false);
      if (value !== last) post({ type: "words", place, value });
      // Doesn't wait for the editor's answer, so the old words don't flash by.
      if (latest) latest = writeWords(latest, place, value);
      draw();
    }

    function receive(next: Content) {
      latest = next;
      const open = typing.current;
      if (open) {
        const value = readWords(next, open.place);
        const echo = value === null ? -1 : open.sent.indexOf(value);
        if (value === null) finish();
        else if (value === open.last) open.sent = [];
        // The editor is still catching up with letters typed a moment ago.
        else if (echo >= 0) open.sent.splice(0, echo + 1);
        else {
          open.sent = [];
          open.last = value;
          open.box.set(value);
        }
      }
      draw();
    }

    const stop = listen<ToCanvas>(
      () => window.parent,
      (message) => {
        if (message.type === "view") return setView(message);
        if (message.type === "scroll") return setScroll({ target: message.target });
        const site = message.site ?? latest?.site;
        const catalog = message.catalog ?? latest?.catalog;
        if (site && catalog) receive({ site, catalog, sections: message.sections });
      },
    );

    const inOverlay = (event: Event) => overlay.current !== null && event.composedPath().includes(overlay.current);
    const inBox = (event: Event) => event.target instanceof Node && Boolean(typing.current?.box.element.contains(event.target));

    const onDown = (event: MouseEvent) => {
      // The fields of a form are there to look at.
      const control = event.target instanceof Element && event.target.closest("input, select, textarea");
      // The cursor stays in the text until the click is complete, so nothing moves away from under the pointer.
      if (control || (typing.current && !inBox(event))) event.preventDefault();
    };
    // Clicks choose what to edit instead of following links or sending forms.
    const onClick = (event: MouseEvent) => {
      if (inBox(event)) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      finish();
      if (inOverlay(event) || !(event.target instanceof Element)) return;
      const element = event.target;
      const words = element.closest<HTMLElement>("[data-words]");
      const summary = element.closest("summary");
      // Answers still open and close, so their text can be reached. Clicking the question itself only opens it.
      if (words || !summary) event.preventDefault();
      if (words && summary) summary.closest("details")?.setAttribute("open", "");
      event.stopPropagation();
      if (words && edit(words, { x: event.clientX, y: event.clientY })) return;
      const target = targetOf(element);
      if (!target) return;
      const field = element.closest<HTMLElement>("[data-field]");
      const item = element.closest<HTMLElement>("[data-item]");
      post({
        type: "select",
        target,
        ...(field ? { field: field.dataset.field } : {}),
        ...(item ? { item: item.dataset.item, field: field?.dataset.field ?? item.dataset.field } : {}),
      });
    };
    const onOver = (event: PointerEvent) => {
      if (event.pointerType === "touch" || inOverlay(event)) return;
      setHovered(event.target instanceof Element ? targetOf(event.target) : null);
    };
    const onMove = () => setWriting(false);
    const onLeave = () => setHovered(null);
    const onKey = (event: KeyboardEvent) => {
      const key = shortcut(event);
      if (!key) return;
      event.preventDefault();
      post({ type: "key", key });
    };
    const swallow = (event: Event) => event.preventDefault();

    window.addEventListener("mousedown", onDown, true);
    window.addEventListener("click", onClick, true);
    window.addEventListener("submit", swallow, true);
    window.addEventListener("pointerover", onOver, true);
    window.addEventListener("pointermove", onMove);
    document.documentElement.addEventListener("pointerleave", onLeave);
    window.addEventListener("keydown", onKey);
    post({ type: "ready" });
    return () => {
      stop();
      typing.current?.box.close();
      typing.current = null;
      window.removeEventListener("mousedown", onDown, true);
      window.removeEventListener("click", onClick, true);
      window.removeEventListener("submit", swallow, true);
      window.removeEventListener("pointerover", onOver, true);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  // An undo can take away the very thing that was being typed in.
  useLayoutEffect(() => {
    if (typing.current && !typing.current.box.element.isConnected) {
      typing.current.box.close();
      typing.current = null;
    }
  }, [content]);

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
      <style>{`:root{--px:${1 / (view?.scale ?? 1)}px}${TYPING_CSS}`}</style>
      <SiteFrame ctx={ctx}>
        <PageSections sections={content.sections} ctx={ctx} />
      </SiteFrame>
      <Overlay
        ref={overlay}
        sections={content.sections}
        selected={view?.selected ?? null}
        hovered={hovered}
        scale={view?.scale ?? 1}
        quiet={writing}
        content={content}
        onCommand={(command, id) => post({ type: "command", command, id })}
      />
    </>
  );
}
