"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/** A row that scrolls by touch, wheel or keyboard; the buttons are a shortcut. */
export function Carousel({ children, className = "", labels }: { children: ReactNode; className?: string; labels: Record<"previous" | "next", string> }) {
  const track = useRef<HTMLUListElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });

  useEffect(() => {
    const element = track.current;
    if (!element) return;
    const measure = () => {
      const position = Math.abs(element.scrollLeft);
      setEdge({ start: position < 4, end: position + element.clientWidth >= element.scrollWidth - 4 });
    };
    measure();
    element.addEventListener("scroll", measure, { passive: true });
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => {
      element.removeEventListener("scroll", measure);
      observer.disconnect();
    };
  }, []);

  const move = (direction: 1 | -1) => {
    const element = track.current;
    if (!element) return;
    const step = (element.firstElementChild?.getBoundingClientRect().width ?? element.clientWidth) + 24;
    const sign = getComputedStyle(element).direction === "rtl" ? -1 : 1;
    element.scrollBy({ left: direction * sign * step, behavior: "smooth" });
  };

  return (
    <div className="carousel">
      <ul ref={track} className={className} tabIndex={0}>
        {children}
      </ul>
      {!(edge.start && edge.end) && (
        <div className="carousel-buttons">
          <button type="button" onClick={() => move(-1)} disabled={edge.start} aria-label={labels.previous}>
            <Chevron />
          </button>
          <button type="button" onClick={() => move(1)} disabled={edge.end} aria-label={labels.next}>
            <Chevron next />
          </button>
        </div>
      )}
    </div>
  );
}

export function Chevron({ next = false }: { next?: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d={next ? "m7.5 4 6 6-6 6" : "m12.5 4-6 6 6 6"} />
    </svg>
  );
}
