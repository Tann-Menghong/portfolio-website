"use client";

import { Copy, SquareArrowOutUpRight, Trash2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button, buttonClass } from "@/admin/ui/button";
import { Field, Input, Textarea } from "@/admin/ui/form";
import { Dialog, useConfirm } from "@/admin/ui/overlay";
import { When } from "@/admin/ui/when";
import { useRun } from "@/admin/use-run";
import { LEAVE_QUESTION } from "@/admin/use-unsaved";
import { extensionOf, fileSize, type MediaItem } from "@/lib/media";
import { deleteMedia, getUses, updateMedia } from "@/server/actions/media";
import { Thumb } from "./browser";
import { dropMedia, patchMedia } from "./store";

/** One file: a closer look, its name and description, and where it's used. */
export function FileDetails({ item, onClose }: { item: MediaItem; onClose: () => void }) {
  const [name, setName] = useState(item.name);
  const [alt, setAlt] = useState(item.alt);
  const [uses, setUses] = useState<{ label: string; href: string }[] | null>(null);
  const { busy, run } = useRun();
  const confirm = useConfirm();
  const dirty = name !== item.name || alt !== item.alt;

  useEffect(() => {
    let current = true;
    void getUses(item.id).then((result) => {
      if (current && result.ok) setUses(result.data);
    });
    return () => {
      current = false;
    };
  }, [item.id]);

  async function close() {
    if (!dirty || (await confirm({ ...LEAVE_QUESTION, title: "Close without saving?", action: "Close" }))) onClose();
  }

  async function remove() {
    const places = [...new Set(uses?.map(({ label }) => label))];
    const sure = await confirm({
      title: `Delete “${item.name}”?`,
      body: places.length
        ? `It’s still used in ${new Intl.ListFormat("en").format(places)}, which would show an empty space instead.`
        : "This can’t be undone.",
      action: "Delete file",
      danger: true,
    });
    if (!sure) return;
    run(
      () => deleteMedia([item.id]),
      () => {
        dropMedia([item.id]);
        onClose();
      },
    );
  }

  const copy = () =>
    navigator.clipboard.writeText(new URL(item.src, location.href).href).then(
      () => toast.success("Link copied."),
      () => toast.error("Your browser didn’t allow copying. Open the file and copy its address instead."),
    );

  return (
    <Dialog
      open
      onOpenChange={(open) => !open && void close()}
      title={item.name}
      wide
      footer={
        <>
          <Button variant="danger" icon={Trash2} onClick={remove} disabled={busy} className="me-auto">
            Delete
          </Button>
          <Button
            variant="primary"
            busy={busy}
            disabled={!dirty}
            onClick={() =>
              run(
                () => updateMedia(item.id, { name, alt }),
                (saved) => {
                  patchMedia(item.id, saved);
                  onClose();
                },
              )
            }
          >
            Save
          </Button>
        </>
      }
    >
      <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="grid min-h-56 place-items-center self-start overflow-hidden rounded-control bg-sunken p-3">
          <Preview item={item} />
        </div>
        <div className="grid content-start gap-5">
          <Field label="Name" help="Only you see it, when looking for the file.">
            {(ids) => <Input {...ids} value={name} onChange={(event) => setName(event.target.value)} maxLength={160} />}
          </Field>
          {item.kind === "image" && (
            <Field label="Description" help="Read aloud to people who can’t see the image. It’s filled in wherever you add the image from now on.">
              {(ids) => <Textarea {...ids} value={alt} onChange={(event) => setAlt(event.target.value)} rows={2} maxLength={500} />}
            </Field>
          )}
          <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-5 gap-y-1 text-sm [&_dt]:text-dim">
            <dt>Type</dt>
            <dd className="uppercase">{extensionOf(item.src)}</dd>
            {item.width && (
              <>
                <dt>Dimensions</dt>
                <dd>
                  {item.width} × {item.height}
                </dd>
              </>
            )}
            <dt>Size</dt>
            <dd>{fileSize(item.size)}</dd>
            <dt>Added</dt>
            <dd>
              <When at={item.createdAt} />
            </dd>
            <dt>Used in</dt>
            <dd>
              {!uses ? (
                <span className="text-dim">Looking…</span>
              ) : uses.length ? (
                <ul>
                  {uses.map(({ label, href }) => (
                    <li key={href + label}>
                      <Link href={href} className="text-brand-text hover:underline">
                        {label}
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                "Nothing yet"
              )}
            </dd>
          </dl>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" icon={Copy} onClick={copy}>
              Copy link
            </Button>
            <a href={item.src} target="_blank" rel="noopener" className={buttonClass({ size: "sm" })}>
              <SquareArrowOutUpRight size={16} aria-hidden /> Open
            </a>
          </div>
        </div>
      </div>
    </Dialog>
  );
}

function Preview({ item }: { item: MediaItem }) {
  const fits = "max-h-[58vh] max-w-full";
  if (item.kind === "image") {
    // eslint-disable-next-line @next/next/no-img-element -- shown as uploaded
    return <img src={item.src} alt={item.alt} width={item.width ?? undefined} height={item.height ?? undefined} className={`${fits} h-auto w-auto object-contain`} />;
  }
  if (item.mime.startsWith("video/")) return <video src={item.src} controls className={fits} />;
  if (item.mime.startsWith("audio/")) return <audio src={item.src} controls className="w-full max-w-sm" />;
  if (item.mime.startsWith("font/")) {
    const family = `file-${item.id}`;
    return (
      <div className="w-full self-stretch p-3 text-xl leading-snug break-words" style={{ fontFamily: `"${family}", sans-serif` }}>
        <style>{`@font-face{font-family:"${family}";src:url("${item.src}")}`}</style>
        <p className="mb-3 text-5xl">Ag</p>
        <p>ABCDEFGHIJKLMNOPQRSTUVWXYZ</p>
        <p>abcdefghijklmnopqrstuvwxyz</p>
        <p>0123456789 ?!&amp;@€$</p>
      </div>
    );
  }
  return <Thumb item={item} />;
}
