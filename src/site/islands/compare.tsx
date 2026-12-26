"use client";

import { useRef, type CSSProperties, type PointerEvent, type ReactNode } from "react";

/**
 * Two pictures on top of each other with a handle between them. The hidden slider
 * is what keyboards and screen readers use; pointers can grab the picture anywhere.
 */
export function CompareSlider({
  before,
  after,
  beforeLabel,
  afterLabel,
  start,
  ratio,
  ...rest
}: {
  before: ReactNode;
  after: ReactNode;
  beforeLabel: string;
  afterLabel: string;
  start: number;
  ratio: string;
}) {
  const root = useRef<HTMLDivElement>(null);
  const slider = useRef<HTMLInputElement>(null);

  const place = (percent: number) => root.current?.style.setProperty("--at", `${percent}%`);

  function follow(event: PointerEvent<HTMLDivElement>) {
    if (event.type === "pointerdown") {
      if (event.button !== 0) return;
      event.currentTarget.setPointerCapture(event.pointerId);
    } else if (!event.currentTarget.hasPointerCapture(event.pointerId)) {
      return;
    }
    const { left, width } = event.currentTarget.getBoundingClientRect();
    const percent = Math.min(100, Math.max(0, ((event.clientX - left) / width) * 100));
    place(percent);
    if (slider.current) slider.current.value = String(Math.round(percent));
  }

  return (
    <div
      ref={root}
      className="compare"
      style={{ "--at": `${start}%`, "--ratio": ratio } as CSSProperties}
      onPointerDown={follow}
      onPointerMove={follow}
      {...rest}
    >
      <div className="compare-side">{after}</div>
      <div className="compare-side compare-before">{before}</div>
      {beforeLabel && <span className="compare-label">{beforeLabel}</span>}
      {afterLabel && <span className="compare-label compare-label-after">{afterLabel}</span>}
      <input
        ref={slider}
        type="range"
        min={0}
        max={100}
        defaultValue={start}
        aria-label={[beforeLabel, afterLabel].filter(Boolean).join(" / ") || undefined}
        onInput={(event) => place(Number(event.currentTarget.value))}
      />
      <span className="compare-handle" aria-hidden="true">
        <svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="2.2">
          <path d="m8 6-5 5 5 5M14 6l5 5-5 5" />
        </svg>
      </span>
    </div>
  );
}
