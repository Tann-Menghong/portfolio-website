"use client";

import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import { Button } from "@/admin/ui/button";
import { Input } from "@/admin/ui/form";
import { Dialog } from "@/admin/ui/overlay";
import type { MediaItem } from "@/lib/media";
import { safeHref } from "@/lib/text";
import { MediaBrowser, type Accept } from "./browser";

export type Picked = { src: string; name: string; alt: string; width: number | null; height: number | null };
type Request = { accept: Accept; multiple?: boolean };

const PickerContext = createContext<(request: Request) => Promise<Picked[]>>(async () => []);

/** `const [image] = await pick({ accept: "image" })`. An empty list means nothing was chosen. */
export const useMediaPicker = () => useContext(PickerContext);

const toPicked = ({ src, name, alt, width, height }: MediaItem): Picked => ({ src, name, alt, width, height });

export function MediaPickerProvider({ children }: { children: ReactNode }) {
  const [request, setRequest] = useState<Request | null>(null);
  const [open, setOpen] = useState(false);
  const [chosen, setChosen] = useState<MediaItem[]>([]);
  const [address, setAddress] = useState("");
  const resolve = useRef<(picked: Picked[]) => void>(() => {});

  const pick = useCallback((next: Request) => {
    setRequest(next);
    setChosen([]);
    setAddress("");
    setOpen(true);
    return new Promise<Picked[]>((done) => {
      resolve.current = done;
    });
  }, []);

  function finish(picked: Picked[]) {
    setOpen(false);
    resolve.current(picked);
  }

  const { accept = "any", multiple = false } = request ?? {};
  const noun = accept === "image" ? "image" : accept === "font" ? "font" : "file";
  const link = safeHref(address);

  return (
    <PickerContext value={pick}>
      {children}
      <Dialog
        open={open}
        onOpenChange={(next) => !next && finish([])}
        title={multiple ? `Choose ${noun}s` : `Choose ${noun === "image" ? "an image" : `a ${noun}`}`}
        wide
        footer={
          multiple ? (
            <>
              <Button onClick={() => finish([])}>Cancel</Button>
              <Button variant="primary" disabled={!chosen.length} onClick={() => finish(chosen.map(toPicked))}>
                {chosen.length > 1 ? `Add ${chosen.length} ${noun}s` : `Add ${noun}`}
              </Button>
            </>
          ) : (
            <form
              className="flex w-full flex-wrap items-center gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                if (link) finish([{ src: link, name: address, alt: "", width: null, height: null }]);
              }}
            >
              <label htmlFor="media-address" className="text-sm text-dim">
                Or use a web address
              </label>
              <Input
                id="media-address"
                value={address}
                onChange={(event) => setAddress(event.target.value)}
                placeholder={`https://…`}
                className="min-w-40 flex-1"
              />
              <Button type="submit" disabled={!link}>
                Use it
              </Button>
            </form>
          )
        }
      >
        <MediaBrowser
          accept={accept}
          selected={chosen.map((item) => item.id)}
          onSelect={(item) => {
            if (!multiple) return finish([toPicked(item)]);
            setChosen((list) => (list.some((i) => i.id === item.id) ? list.filter((i) => i.id !== item.id) : [...list, item]));
          }}
          onUploaded={(items) => {
            if (!multiple) finish([toPicked(items[0])]);
            else setChosen((list) => [...list, ...items]);
          }}
        />
      </Dialog>
    </PickerContext>
  );
}
