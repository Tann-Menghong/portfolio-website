"use client";

import clsx from "clsx";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { Catalog } from "@/lib/content/cards";
import type { Section } from "@/lib/content/sections";
import type { Site } from "@/lib/content/site";
import { listen, send, type FromCanvas, type Target } from "./protocol";

export type Device = "desktop" | "tablet" | "mobile";

const WIDTHS = { tablet: 820, mobile: 390 };
/** Narrower than this and a computer layout would stop looking like one, so it is scaled down instead. */
const DESKTOP = 1280;

export function Preview({
  sections,
  site,
  catalog,
  device,
  mode,
  selected,
  scroll,
  onMessage,
}: {
  sections: Section[];
  site: Site;
  catalog: Catalog;
  device: Device;
  mode: "light" | "dark";
  selected: Target | null;
  /** A new object each time something should be brought into view. */
  scroll: { target: Target } | null;
  onMessage: (message: Exclude<FromCanvas, { type: "ready" }>) => void;
}) {
  const area = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  /** Counts how often the frame has loaded, so a reload gets everything again. */
  const [ready, setReady] = useState(0);
  const sent = useRef<{ site: Site; catalog: Catalog } | null>(null);

  const receive = useEffectEvent((message: FromCanvas) => {
    if (message.type !== "ready") return onMessage(message);
    sent.current = null;
    setReady((count) => count + 1);
  });

  useEffect(() => {
    const stop = listen<FromCanvas>(() => frame.current?.contentWindow, (message) => receive(message));
    const observer = new ResizeObserver(([{ contentRect }]) => {
      // Hidden on small screens while editing. The last known size keeps the frame alive.
      if (contentRect.width) setSize({ width: contentRect.width, height: contentRect.height });
    });
    observer.observe(area.current!);
    return () => {
      stop();
      observer.disconnect();
    };
  }, []);

  const width = device === "desktop" ? Math.max(size.width, DESKTOP) : WIDTHS[device];
  const scale = Math.min(1, size.width / width) || 1;

  useEffect(() => {
    const to = frame.current?.contentWindow;
    if (!ready || !to) return;
    const same = sent.current?.site === site && sent.current.catalog === catalog;
    send(to, { type: "render", sections, ...(same ? {} : { site, catalog }) });
    sent.current = { site, catalog };
  }, [ready, sections, site, catalog]);

  useEffect(() => {
    const to = frame.current?.contentWindow;
    if (ready && to) send(to, { type: "view", mode, scale, selected });
  }, [ready, mode, scale, selected]);

  useEffect(() => {
    const to = frame.current?.contentWindow;
    if (ready && to && scroll) send(to, { type: "scroll", target: scroll.target });
  }, [ready, scroll]);

  return (
    <div ref={area} className="relative size-full overflow-hidden">
      {size.width > 0 && (
        <iframe
          ref={frame}
          src="/admin/preview"
          title="Page preview"
          className={clsx("absolute top-0 origin-top-left bg-panel", device !== "desktop" && "shadow-[0_0_0_1px_var(--line-strong)]")}
          style={{
            width,
            height: size.height / scale,
            transform: `scale(${scale})`,
            // Centred by hand, because a scaled element still takes up its full width.
            left: Math.max(0, (size.width - width * scale) / 2),
          }}
        />
      )}
      {!ready && <p className="absolute inset-0 grid place-items-center bg-canvas text-dim">Loading the preview…</p>}
    </div>
  );
}
