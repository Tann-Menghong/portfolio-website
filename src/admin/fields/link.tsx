"use client";

import { FolderOpen, Link2 } from "lucide-react";
import { useState } from "react";
import { useLibrary } from "@/admin/library";
import { useMediaPicker } from "@/admin/media/shared";
import { Button, IconButton } from "@/admin/ui/button";
import { Field, Input, Switch } from "@/admin/ui/form";
import { Popover } from "@/admin/ui/overlay";
import type { LinkValue } from "@/lib/content/values";
import { safeHref } from "@/lib/text";

/** An address box with a shortcut to everything on the site. */
export function HrefInput({
  value,
  onChange,
  placeholder = "/page or https://…",
  ...ids
}: {
  value: string;
  onChange: (href: string) => void;
  placeholder?: string;
  id?: string;
  "aria-describedby"?: string;
  "aria-label"?: string;
}) {
  const { links } = useLibrary();
  const pick = useMediaPicker();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const search = query.trim().toLowerCase();
  const shown = links.filter((link) => !search || `${link.label} ${link.href}`.toLowerCase().includes(search));
  const refused = value.trim() !== "" && !safeHref(value);

  const choose = (href: string) => {
    onChange(href);
    setOpen(false);
  };

  return (
    <div>
      <div className="relative">
        <Input
          {...ids}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          inputMode="url"
          autoCapitalize="none"
          spellCheck={false}
          aria-invalid={refused || undefined}
          className="pe-11"
        />
        <Popover
          open={open}
          onOpenChange={setOpen}
          align="end"
          className="w-80"
          trigger={<IconButton icon={Link2} label="Choose from your site" className="absolute inset-y-0 end-0.5 my-auto" />}
        >
          <Input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search your site" aria-label="Search your site" />
          <div className="mt-2 max-h-64 overflow-y-auto">
            {(["Pages", "Projects", "Posts"] as const).map((group) => {
              const rows = shown.filter((link) => link.group === group);
              return rows.length ? (
                <div key={group} className="mb-2">
                  <p className="px-2 py-1 text-xs text-dim">{group}</p>
                  {rows.map((link) => (
                    <button
                      key={link.href}
                      type="button"
                      onClick={() => choose(link.href)}
                      className="flex w-full items-baseline justify-between gap-3 rounded-control px-2 py-1.5 text-start text-sm hover:bg-sunken"
                    >
                      <span className="truncate">{link.label}</span>
                      <span className="max-w-[45%] truncate text-xs text-dim">{link.href}</span>
                    </button>
                  ))}
                </div>
              ) : null;
            })}
            {!shown.length && <p className="px-2 py-3 text-sm text-dim">Nothing matches.</p>}
          </div>
          <Button
            size="sm"
            icon={FolderOpen}
            className="w-full"
            onClick={async () => {
              setOpen(false);
              const [file] = await pick({ accept: "any" });
              if (file) onChange(file.src);
            }}
          >
            Link to a file
          </Button>
        </Popover>
      </div>
      {refused && <p className="mt-1 text-sm text-danger">This kind of link isn’t allowed.</p>}
    </div>
  );
}

export function LinkInput({ label, help, value, onChange }: { label: string; help?: string; value: LinkValue; onChange: (link: LinkValue) => void }) {
  return (
    <fieldset className="grid gap-3 rounded-control border p-3">
      <legend className="px-1 text-sm font-medium">{label}</legend>
      {help && <p className="-mt-1 text-sm text-dim">{help}</p>}
      <Field label="Text">
        {(ids) => <Input {...ids} value={value.label} onChange={(event) => onChange({ ...value, label: event.target.value })} placeholder="Leave empty to hide" />}
      </Field>
      <Field label="Goes to">{(ids) => <HrefInput {...ids} value={value.href} onChange={(href) => onChange({ ...value, href })} />}</Field>
      <Switch label="Open in a new tab" checked={value.newTab} onChange={(newTab) => onChange({ ...value, newTab })} />
    </fieldset>
  );
}
