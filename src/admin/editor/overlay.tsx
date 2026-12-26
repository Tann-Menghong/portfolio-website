"use client";

import { ArrowDown, ArrowUp, Copy, Plus, Trash2, type LucideIcon } from "lucide-react";
import { useLayoutEffect, useState, type CSSProperties, type Ref } from "react";
import { createPortal } from "react-dom";
import { SECTIONS, type Section } from "@/lib/content/sections";
import { FOOTER, HEADER, type SectionCommand, type Target } from "./protocol";

/*
 * Outlines and buttons drawn over the preview. They live in a shadow root, out of
 * reach of the site's own styles and of anything written in the custom CSS box.
 */

const CSS_TEXT = `
:host { all: initial; }
* { box-sizing: border-box; }
.box { position: absolute; pointer-events: none; z-index: 2147483000; font: 600 var(--u)/1 system-ui, sans-serif; }
.box[data-fixed] { position: fixed; }
.line { position: absolute; inset: 0; border: calc(var(--u) * 0.16) solid #2b4bf2; box-shadow: inset 0 0 0 calc(var(--u) * 0.1) rgb(255 255 255 / .6); }
.hover .line { opacity: .55; }
.tag { position: absolute; top: 0; left: 0; padding: .45em .75em; background: #2b4bf2; color: #fff; white-space: nowrap; }
.tag, .bar, .add { --ring: 0 0 0 calc(var(--u) * 0.1) rgb(255 255 255 / .6); box-shadow: var(--ring), 0 .3em 1em rgb(8 12 30 / .3); }
.bar { position: absolute; top: .55em; right: .55em; display: flex; gap: 1px; background: #1d2a63; border-radius: .5em; overflow: hidden; pointer-events: auto; }
button { display: grid; place-items: center; width: 2.6em; height: 2.6em; padding: 0; border: 0; background: #2b4bf2; color: #fff; font: inherit; cursor: pointer; }
button:hover { background: #1c36c4; }
button:disabled { color: rgb(255 255 255 / .45); cursor: default; background: #2b4bf2; }
button:focus-visible { outline: .18em solid #fff; outline-offset: -.35em; }
svg { width: 1.3em; height: 1.3em; }
.add { position: absolute; left: 50%; width: auto; height: 2.3em; padding: 0 .9em; display: flex; align-items: center; gap: .35em; border-radius: 2em; transform: translateX(-50%); pointer-events: auto; }
.add.top { top: 0; transform: translate(-50%, -50%); }
.add.top[data-first] { transform: translate(-50%, .5em); }
.add.bottom { bottom: 0; transform: translate(-50%, 50%); }
`;

export function findTarget(target: Target): HTMLElement | null {
  const selector =
    target === HEADER ? '[data-part="header"]' : target === FOOTER ? '[data-part="footer"]' : `[data-section="${CSS.escape(target)}"]`;
  return document.querySelector<HTMLElement>(selector);
}

type Box = { top: number; left: number; width: number; height: number; fixed: boolean };

function measure(target: Target): Box | null {
  const element = findTarget(target);
  if (!element) return null;
  const rect = element.getBoundingClientRect();
  if (!rect.width) return null;
  // A sticky header stays put while the page scrolls, so its outline has to as well.
  const fixed = target === HEADER && ["sticky", "fixed"].includes(getComputedStyle(element).position);
  const shift = fixed ? { x: 0, y: 0 } : { x: window.scrollX, y: window.scrollY };
  return { top: rect.top + shift.y, left: rect.left + shift.x, width: rect.width, height: rect.height, fixed };
}

export function Overlay({
  ref,
  sections,
  selected,
  hovered,
  scale,
  quiet,
  content,
  onCommand,
}: {
  ref: Ref<HTMLDivElement>;
  sections: Section[];
  selected: Target | null;
  hovered: Target | null;
  scale: number;
  /** Leaves only the outline, so nothing covers the words someone is typing. */
  quiet: boolean;
  /** Anything whose change may move things around. */
  content: unknown;
  /** `id` is empty on a page without sections. */
  onCommand: (command: SectionCommand, id: string) => void;
}) {
  const [root, setRoot] = useState<ShadowRoot | null>(null);
  const [boxes, setBoxes] = useState<{ selected: Box | null; hovered: Box | null }>({ selected: null, hovered: null });

  useLayoutEffect(() => {
    const update = () => setBoxes({ selected: selected ? measure(selected) : null, hovered: hovered && hovered !== selected ? measure(hovered) : null });
    update();
    const observer = new ResizeObserver(update);
    observer.observe(document.body);
    for (const target of [selected, hovered]) {
      const element = target && findTarget(target);
      if (element) observer.observe(element);
    }
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [selected, hovered, content, scale]);

  const host = (node: HTMLDivElement | null) => {
    if (typeof ref === "function") ref(node);
    else if (ref) ref.current = node;
    if (node && !node.shadowRoot) setRoot(node.attachShadow({ mode: "open" }));
  };

  // The preview is often shown smaller than life, so the controls grow to stay the same size.
  const unit = { "--u": `${12.5 / scale}px` } as CSSProperties;
  const visible = sections.filter((section) => !section.hidden);
  const index = visible.findIndex((section) => section.id === selected);
  const name = (target: Target) => {
    if (target === HEADER) return "Header";
    if (target === FOOTER) return "Footer";
    const section = sections.find((s) => s.id === target);
    return section ? SECTIONS[section.type].label : "";
  };
  const place = ({ fixed, ...box }: Box) => ({ style: { ...unit, ...box }, "data-fixed": fixed || undefined });
  const action = (icon: LucideIcon, label: string, command: SectionCommand, disabled = false) => {
    const Icon = icon;
    return (
      <button type="button" title={label} aria-label={label} disabled={disabled} onClick={() => selected && onCommand(command, selected)}>
        <Icon strokeWidth={2.2} />
      </button>
    );
  };

  return (
    <div ref={host}>
      {root &&
        createPortal(
          <>
            <style>{CSS_TEXT}</style>
            {hovered && boxes.hovered && !quiet && (
              <div className="box hover" {...place(boxes.hovered)}>
                <div className="line" />
                <div className="tag">{name(hovered)}</div>
              </div>
            )}
            {selected && boxes.selected && (
              <div className="box" {...place(boxes.selected)}>
                <div className="line" />
                {!quiet && <div className="tag">{name(selected)}</div>}
                {index >= 0 && !quiet && (
                  <>
                    <div className="bar">
                      {action(ArrowUp, "Move up", "up", index === 0)}
                      {action(ArrowDown, "Move down", "down", index === visible.length - 1)}
                      {action(Copy, "Duplicate", "duplicate")}
                      {action(Trash2, "Delete", "remove")}
                    </div>
                    <button type="button" className="add top" data-first={index === 0 || undefined} onClick={() => onCommand("add-before", selected)}>
                      <Plus strokeWidth={2.4} /> Add above
                    </button>
                    <button type="button" className="add bottom" onClick={() => onCommand("add-after", selected)}>
                      <Plus strokeWidth={2.4} /> Add below
                    </button>
                  </>
                )}
              </div>
            )}
            {!sections.length && (
              <div className="box" style={{ ...unit, top: 160, left: 0, width: "100%", height: 80 }}>
                <button type="button" className="add bottom" onClick={() => onCommand("add-after", "")}>
                  <Plus strokeWidth={2.4} /> Add your first section
                </button>
              </div>
            )}
          </>,
          root,
        )}
    </div>
  );
}
