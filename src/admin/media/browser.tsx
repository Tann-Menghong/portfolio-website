"use client";

import clsx from "clsx";
import { Check, FileText, Film, Music, Search, Type, Upload } from "lucide-react";
import { useDeferredValue, useId, useRef, useState, type DragEvent, type ReactNode } from "react";
import { Button } from "@/admin/ui/button";
import { Input, Segmented } from "@/admin/ui/form";
import { Empty } from "@/admin/ui/layout";
import { thumbnail } from "@/lib/images";
import { extensionOf, FILE_TYPES, FONT_TYPES, fileSize, RASTER_TYPES, type MediaItem } from "@/lib/media";
import { loadMedia, uploadMedia, useMedia } from "./store";

export type Accept = "any" | "image" | "file" | "font";

const list = (extensions: readonly string[]) => extensions.map((e) => `.${e}`).join(",");
const ACCEPT: Record<Accept, string> = {
  any: list([...RASTER_TYPES, ...Object.keys(FILE_TYPES)]),
  image: list([...RASTER_TYPES, "svg"]),
  file: list(Object.keys(FILE_TYPES)),
  font: list(FONT_TYPES),
};

const matches = (item: MediaItem, accept: Accept) =>
  accept === "any" || (accept === "font" ? item.mime.startsWith("font/") : accept === item.kind);

export function Thumb({ item, className }: { item: Pick<MediaItem, "kind" | "mime" | "src" | "alt">; className?: string }) {
  if (item.kind === "image") {
    // eslint-disable-next-line @next/next/no-img-element -- already resized
    return <img src={thumbnail(item.src, 320)} alt={item.alt} loading="lazy" decoding="async" className={clsx("size-full object-contain", className)} />;
  }
  const Icon = item.mime.startsWith("video/") ? Film : item.mime.startsWith("audio/") ? Music : item.mime.startsWith("font/") ? Type : FileText;
  return (
    <span className="grid place-items-center gap-1.5 text-dim">
      <Icon size={30} strokeWidth={1.5} aria-hidden />
      <span className="text-xs font-medium uppercase">{extensionOf(item.src)}</span>
    </span>
  );
}

/** The grid of files, with search and uploading. What a click does is up to whoever shows it. */
export function MediaBrowser({
  accept = "any",
  selected = [],
  onSelect,
  onUploaded,
  toolbar,
}: {
  accept?: Accept;
  selected?: string[];
  onSelect: (item: MediaItem) => void;
  onUploaded?: (items: MediaItem[]) => void;
  toolbar?: ReactNode;
}) {
  const { items, failed, uploading } = useMedia();
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<"any" | "image" | "file">("any");
  const [dropping, setDropping] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const searchId = useId();
  const search = useDeferredValue(query.trim().toLowerCase());

  const shown = items?.filter(
    (item) => matches(item, accept) && matches(item, kind) && (!search || `${item.name} ${item.alt}`.toLowerCase().includes(search)),
  );

  async function upload(files: Iterable<File>) {
    const done = await uploadMedia([...files]);
    const usable = done.filter((item) => matches(item, accept));
    if (usable.length) onUploaded?.(usable);
  }

  const dropHandlers = {
    onDragOver: (event: DragEvent) => {
      if (!event.dataTransfer.types.includes("Files")) return;
      event.preventDefault();
      setDropping(true);
    },
    onDragLeave: (event: DragEvent) => {
      if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDropping(false);
    },
    onDrop: (event: DragEvent) => {
      if (!event.dataTransfer.files.length) return;
      event.preventDefault();
      setDropping(false);
      void upload(event.dataTransfer.files);
    },
  };

  return (
    <div {...dropHandlers} className="relative">
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-44 flex-1">
          <Search size={16} className="pointer-events-none absolute inset-y-0 start-3 my-auto text-dim" aria-hidden />
          <label htmlFor={searchId} className="sr-only">Search files</label>
          <Input id={searchId} type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name" className="ps-9" />
        </div>
        {accept === "any" && (
          <Segmented
            label="Kind of file"
            value={kind}
            onChange={(value) => setKind(value as typeof kind)}
            options={[
              { value: "any", label: "All" },
              { value: "image", label: "Images" },
              { value: "file", label: "Files" },
            ]}
          />
        )}
        {toolbar}
        <Button variant="primary" icon={Upload} busy={uploading !== null} onClick={() => input.current?.click()}>
          {uploading ? `Uploading ${Math.min(uploading.done + 1, uploading.total)} of ${uploading.total}` : "Upload"}
        </Button>
        <input
          ref={input}
          type="file"
          multiple
          accept={ACCEPT[accept]}
          className="hidden"
          onChange={(event) => {
            void upload([...(event.target.files ?? [])]);
            event.target.value = "";
          }}
        />
      </div>

      {failed && !items ? (
        <Empty title="The library didn’t load" action={<Button onClick={() => loadMedia()}>Try again</Button>} />
      ) : !shown ? (
        <div className="grid min-h-48 place-items-center text-dim">Loading…</div>
      ) : shown.length === 0 ? (
        <button
          type="button"
          onClick={() => input.current?.click()}
          className="grid min-h-56 w-full place-content-center gap-1 rounded-panel border-2 border-dashed border-line-strong px-6 text-center hover:border-brand"
        >
          <span className="font-semibold">{search ? "Nothing matches that search" : "Drop files here, or click to choose"}</span>
          <span className="text-dim">
            {accept === "image" ? "JPEG, PNG, WebP, GIF, AVIF or SVG" : accept === "font" ? "WOFF2, WOFF, TTF or OTF" : "Images, PDF, video, audio, fonts or ZIP"}
          </span>
        </button>
      ) : (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-3">
          {shown.map((item) => {
            const active = selected.includes(item.id);
            return (
              <li key={item.id}>
                <button type="button" onClick={() => onSelect(item)} aria-pressed={selected.length || active ? active : undefined} className="group block w-full rounded-control text-start">
                  <span
                    className={clsx(
                      "relative grid aspect-square place-items-center overflow-hidden rounded-control bg-sunken p-1.5 outline-offset-2",
                      active ? "outline-2 outline-brand" : "group-hover:outline-2 group-hover:outline-line-strong",
                    )}
                  >
                    <Thumb item={item} />
                    {active && (
                      <span className="absolute end-1.5 top-1.5 grid size-6 place-items-center rounded-full bg-brand text-brand-ink">
                        <Check size={15} strokeWidth={3} aria-hidden />
                      </span>
                    )}
                  </span>
                  <span className="mt-1.5 block truncate text-sm">{item.name}</span>
                  <span className="block text-xs text-dim">{item.width ? `${item.width} × ${item.height}` : fileSize(item.size)}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {dropping && (
        <div className="pointer-events-none absolute -inset-2 z-10 grid place-items-center rounded-panel border-2 border-dashed border-brand bg-brand-soft/90 text-lg font-semibold text-brand-text">
          Drop to upload
        </div>
      )}
    </div>
  );
}
