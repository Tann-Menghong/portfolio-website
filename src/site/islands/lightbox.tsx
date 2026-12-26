"use client";

import { useRef, useState, type MouseEvent, type ReactNode } from "react";
import { Chevron } from "./carousel";

type Slide = { src: string; alt: string; caption: string };

/** Opens linked images in place. Without JavaScript the links simply open the image. */
export function Lightbox({
  children,
  labels,
  disabled,
}: {
  children: ReactNode;
  labels: Record<"close" | "previous" | "next", string>;
  disabled?: boolean;
}) {
  const root = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [slides, setSlides] = useState<Slide[]>([]);
  const [index, setIndex] = useState(0);
  const slide = slides[index];

  function open(event: MouseEvent) {
    if (disabled || event.metaKey || event.ctrlKey || event.shiftKey) return;
    const link = (event.target as Element).closest<HTMLAnchorElement>("a[data-lightbox]");
    if (!link || !root.current) return;
    event.preventDefault();
    const links = [...root.current.querySelectorAll<HTMLAnchorElement>("a[data-lightbox]")];
    setSlides(links.map((a) => ({ src: a.href, alt: a.querySelector("img")?.alt ?? "", caption: a.dataset.caption ?? "" })));
    setIndex(links.indexOf(link));
    dialog.current?.showModal();
  }

  const step = (by: number) => setIndex((i) => (i + by + slides.length) % slides.length);

  return (
    <div ref={root} onClick={open}>
      {children}
      <dialog
        ref={dialog}
        className="lightbox"
        aria-label={slide?.caption || slide?.alt || undefined}
        onClick={(event) => {
          event.stopPropagation();
          if (event.target === dialog.current) dialog.current?.close();
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowRight") step(1);
          if (event.key === "ArrowLeft") step(-1);
        }}
      >
        {slide && (
          <>
            <figure>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={slide.src} alt={slide.alt} />
              {slide.caption && <figcaption>{slide.caption}</figcaption>}
            </figure>
            <button type="button" className="lightbox-close" onClick={() => dialog.current?.close()}>
              {labels.close}
            </button>
            {slides.length > 1 && (
              <div className="carousel-buttons">
                <button type="button" onClick={() => step(-1)} aria-label={labels.previous}>
                  <Chevron />
                </button>
                <button type="button" onClick={() => step(1)} aria-label={labels.next}>
                  <Chevron next />
                </button>
              </div>
            )}
          </>
        )}
      </dialog>
    </div>
  );
}
