"use client";

import clsx from "clsx";
import { FileText, ImagePlus, Plus, Trash2, X } from "lucide-react";
import { useState, type DragEvent } from "react";
import { useMediaPicker, type Accept } from "@/admin/media/shared";
import { uploadMedia } from "@/admin/media/store";
import { Button, IconButton } from "@/admin/ui/button";
import { Input, labelledButton } from "@/admin/ui/form";
import { DragHandle, Sortable, SortableItem } from "@/admin/ui/sortable";
import type { ImageValue } from "@/lib/content/values";
import { newId } from "@/lib/id";
import { thumbnail } from "@/lib/images";
import { decoded } from "@/lib/text";

type Picture = NonNullable<ImageValue>;

/** Accepts files dropped straight onto a field. */
export function useFileDrop(onFiles: (files: File[]) => void) {
  const [over, setOver] = useState(false);
  return {
    over,
    handlers: {
      onDragOver: (event: DragEvent) => {
        if (!event.dataTransfer.types.includes("Files")) return;
        event.preventDefault();
        setOver(true);
      },
      onDragLeave: () => setOver(false),
      onDrop: (event: DragEvent) => {
        setOver(false);
        if (!event.dataTransfer.files.length) return;
        event.preventDefault();
        event.stopPropagation();
        onFiles([...event.dataTransfer.files]);
      },
    },
  };
}

export function ImageInput({ value, onChange, id }: { value: ImageValue; onChange: (image: ImageValue) => void; id?: string }) {
  const pick = useMediaPicker();
  const [busy, setBusy] = useState(false);
  const drop = useFileDrop(async ([file]) => {
    setBusy(true);
    const [item] = await uploadMedia([file]);
    setBusy(false);
    if (item?.kind === "image") onChange({ src: item.src, alt: item.alt, width: item.width, height: item.height });
  });

  async function choose() {
    const [image] = await pick({ accept: "image" });
    if (image) onChange({ src: image.src, alt: image.alt, width: image.width, height: image.height });
  }

  if (!value) {
    return (
      <button
        type="button"
        {...labelledButton(id)}
        onClick={choose}
        {...drop.handlers}
        className={clsx(
          "flex min-h-24 w-full items-center justify-center gap-2.5 rounded-control border-2 border-dashed px-4 text-sm font-medium transition-colors",
          drop.over ? "border-brand bg-brand-soft text-brand-text" : "border-line-strong text-dim hover:border-brand hover:text-ink",
        )}
      >
        <ImagePlus size={18} aria-hidden />
        {busy ? "Uploading…" : "Choose or drop an image"}
      </button>
    );
  }
  return (
    <div className={clsx("rounded-control border p-2", drop.over && "outline-2 outline-brand")} {...drop.handlers}>
      <button type="button" id={id} onClick={choose} title="Choose another image" className="grid h-40 w-full place-items-center overflow-hidden rounded-[4px] bg-sunken">
        {/* eslint-disable-next-line @next/next/no-img-element -- already resized */}
        <img src={thumbnail(value.src, 480)} alt="" className="size-full object-contain" />
      </button>
      <Input
        className="mt-2"
        value={value.alt}
        onChange={(event) => onChange({ ...value, alt: event.target.value })}
        placeholder="Describe the image"
        aria-label="Image description, read aloud to people who can’t see it"
      />
      <div className="mt-2 flex gap-2">
        <Button size="sm" onClick={choose} busy={busy} className="flex-1">
          Replace
        </Button>
        <Button size="sm" icon={Trash2} onClick={() => onChange(null)}>
          Remove
        </Button>
      </div>
    </div>
  );
}

export function FileInput({
  value,
  onChange,
  accept = "file",
  id,
}: {
  value: string;
  onChange: (src: string, name: string) => void;
  accept?: Accept;
  id?: string;
}) {
  const pick = useMediaPicker();
  async function choose() {
    const [file] = await pick({ accept });
    if (file) onChange(file.src, file.name);
  }
  return value ? (
    <div className="flex items-center gap-2 rounded-control border border-line-strong py-1 ps-3 pe-1">
      <FileText size={16} className="shrink-0 text-dim" aria-hidden />
      <a href={value} target="_blank" rel="noopener" className="min-w-0 flex-1 truncate text-sm hover:underline">
        {decoded(value.split("/").pop() ?? value)}
      </a>
      <Button size="sm" variant="ghost" {...labelledButton(id)} onClick={choose}>
        Replace
      </Button>
      <IconButton icon={X} label="Remove file" onClick={() => onChange("", "")} />
    </div>
  ) : (
    <Button {...labelledButton(id)} icon={Plus} onClick={choose} className="justify-self-start">
      {accept === "font" ? "Choose a font file" : "Choose a file"}
    </Button>
  );
}

export type GalleryImage = { id: string; image: Picture };

/** Several images in an order you can change by dragging. */
export function GalleryInput({ value, onChange, createId }: { value: GalleryImage[]; onChange: (images: GalleryImage[]) => void; createId: () => string }) {
  const pick = useMediaPicker();
  const [busy, setBusy] = useState(false);
  const add = (images: Picture[]) =>
    onChange([...value, ...images.map(({ src, alt, width, height }) => ({ id: createId(), image: { src, alt, width, height } }))]);
  const drop = useFileDrop(async (files) => {
    setBusy(true);
    const items = await uploadMedia(files);
    setBusy(false);
    add(items.filter((item) => item.kind === "image"));
  });

  return (
    <div {...drop.handlers} className={clsx("rounded-control", drop.over && "outline-2 outline-offset-4 outline-brand")}>
      {value.length > 0 && (
        <Sortable items={value} idOf={(entry) => entry.id} onReorder={onChange}>
          <ul className="mb-3 grid gap-2">
            {value.map((entry, i) => (
              <SortableItem key={entry.id} id={entry.id} className="flex items-center gap-2 rounded-control border bg-panel p-2">
                {(handle) => (
                  <>
                    <DragHandle {...handle} label={`Move image ${i + 1}`} />
                    <span className="grid h-14 w-20 shrink-0 place-items-center overflow-hidden rounded-[4px] bg-sunken">
                      {/* eslint-disable-next-line @next/next/no-img-element -- already resized */}
                      <img src={thumbnail(entry.image.src, 240)} alt="" className="size-full object-contain" />
                    </span>
                    <Input
                      value={entry.image.alt}
                      onChange={(event) =>
                        onChange(value.map((other) => (other.id === entry.id ? { ...entry, image: { ...entry.image, alt: event.target.value } } : other)))
                      }
                      placeholder="Describe the image"
                      aria-label={`Description of image ${i + 1}`}
                    />
                    <IconButton icon={Trash2} label={`Remove image ${i + 1}`} tone="danger" onClick={() => onChange(value.filter((other) => other.id !== entry.id))} />
                  </>
                )}
              </SortableItem>
            ))}
          </ul>
        </Sortable>
      )}
      <Button
        icon={ImagePlus}
        busy={busy}
        onClick={async () => add(await pick({ accept: "image", multiple: true }))}
      >
        Add images
      </Button>
    </div>
  );
}

/** The same for a plain list of images, which have no ids of their own. */
export function PicturesInput({ value, onChange }: { value: Picture[]; onChange: (images: Picture[]) => void }) {
  const seen = new Map<string, number>();
  const images = value.map((image) => {
    const nth = (seen.get(image.src) ?? 0) + 1;
    seen.set(image.src, nth);
    return { id: `${image.src} ${nth}`, image };
  });
  return <GalleryInput value={images} onChange={(next) => onChange(next.map(({ image }) => image))} createId={newId} />;
}
