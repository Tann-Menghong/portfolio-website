"use client";

import { useState } from "react";
import { Field, Input, Switch, Textarea } from "@/admin/ui/form";
import type { SeoValue } from "@/lib/content/values";
import { cleanPath, slugify, truncate } from "@/lib/text";
import { ImageInput } from "./pictures";

/** The last part of a web address. It is tidied up when you leave the box, so typing never fights back. */
export function AddressInput({
  value,
  onChange,
  prefix,
  placeholder,
  parts = false,
  ...ids
}: {
  value: string;
  onChange: (slug: string) => void;
  prefix: string;
  placeholder?: string;
  /** Allow slashes, as in work/2024. */
  parts?: boolean;
  id?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: true;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <div className="control flex items-center !py-0 !pe-0 focus-within:border-transparent focus-within:outline-2 focus-within:-outline-offset-1 focus-within:outline-brand">
      <span className="shrink-0 text-dim">{prefix}</span>
      <input
        {...ids}
        value={draft ?? value}
        placeholder={placeholder}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={() => {
          if (draft === null) return;
          const next = parts ? cleanPath(draft) : slugify(draft);
          setDraft(null);
          if (next !== value) onChange(next);
        }}
        autoCapitalize="none"
        spellCheck={false}
        className="min-h-9 min-w-0 flex-1 bg-transparent pe-3 outline-none"
      />
    </div>
  );
}

/** How the page looks in search results and shared links. */
export function SeoFields({
  value,
  onChange,
  fallback,
  address,
  locked = false,
}: {
  value: SeoValue;
  onChange: (change: Partial<SeoValue>) => void;
  /** What is used when a box is left empty. */
  fallback: { title: string; description: string; picture?: string };
  address: string;
  /** Asks for a password, which search engines don't have. */
  locked?: boolean;
}) {
  const title = value.title || fallback.title;
  const description = value.description || fallback.description;
  return (
    <div className="grid gap-5">
      <div className="rounded-control border px-4 py-3" aria-label="How it may look in search results">
        <p className="truncate text-xs text-dim">{address}</p>
        <p className="truncate text-lg leading-snug text-brand-text">{truncate(title, 60)}</p>
        <p className="text-sm text-dim">{description ? truncate(description, 155) : "Search engines will pick a sentence from the page."}</p>
      </div>
      <Field label="Title in search results">
        {(ids) => <Input {...ids} value={value.title} onChange={(event) => onChange({ title: event.target.value })} placeholder={fallback.title} />}
      </Field>
      <Field label="Description" help="One or two sentences. About 150 characters fit.">
        {(ids) => (
          <Textarea {...ids} value={value.description} onChange={(event) => onChange({ description: event.target.value })} placeholder={fallback.description} rows={3} />
        )}
      </Field>
      <Field label="Picture for shared links" help="Shown when someone posts the link. Wide images work best.">
        {(ids) => <ImageInput id={ids.id} value={value.image} onChange={(image) => onChange({ image })} />}
      </Field>
      {fallback.picture && !value.image && (
        <figure className="-mt-1 max-w-sm">
          {/* eslint-disable-next-line @next/next/no-img-element -- drawn by this site */}
          <img src={fallback.picture} alt="Your name on artwork in your colors" width={1200} height={630} className="h-auto w-full rounded-control border" />
          <figcaption className="mt-1.5 text-sm text-dim">Without a picture of your own, this one is used.</figcaption>
        </figure>
      )}
      <Switch
        label="Hide from search engines"
        help={locked ? "Always on for anything with a password." : "People with the link can still open it."}
        checked={locked || value.hidden}
        disabled={locked}
        onChange={(hidden) => onChange({ hidden })}
      />
    </div>
  );
}
