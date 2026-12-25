"use client";

import { Check, ChevronDown, Upload } from "lucide-react";
import { useState } from "react";
import { useMediaPicker } from "@/admin/media/shared";
import { Button } from "@/admin/ui/button";
import { Field, Input } from "@/admin/ui/form";
import { Popover } from "@/admin/ui/overlay";
import { BUNDLED_FONTS, fontFaces, fontStack, googleFontsHref, SYSTEM_FONTS, type FontChoice } from "@/lib/theme/fonts";

const FACES = BUNDLED_FONTS.map(({ name }) => fontFaces({ source: "bundled", name, url: "" })).join("");
const KINDS = ["Sans", "Display", "Serif", "Mono"] as const;
const KIND_LABELS = { Sans: "Sans serif", Display: "With character", Serif: "Serif", Mono: "Monospaced" };

/** Choose from the fonts that come with the site, the visitor's device, Google Fonts or a file. */
export function FontPicker({ label, value, onChange }: { label: string; value: FontChoice; onChange: (font: FontChoice) => void }) {
  const pick = useMediaPicker();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [google, setGoogle] = useState("");
  const search = query.trim().toLowerCase();
  const googleHref = googleFontsHref([value]);

  const choose = (font: FontChoice) => {
    onChange(font);
    setOpen(false);
  };
  const row = (font: FontChoice) => {
    const current = font.source === value.source && font.name === value.name;
    return (
      <li key={font.name} className="[content-visibility:auto] [contain-intrinsic-size:auto_2.5rem]">
        <button
          type="button"
          onClick={() => choose(font)}
          aria-pressed={current}
          className="flex min-h-10 w-full items-center justify-between gap-3 rounded-control px-2.5 text-start text-[1.0625rem] hover:bg-sunken aria-pressed:bg-brand-soft aria-pressed:text-brand-text"
        >
          <span className="truncate" style={{ fontFamily: fontStack(font) }}>
            {font.name}
          </span>
          {current && <Check size={16} aria-hidden />}
        </button>
      </li>
    );
  };

  return (
    <Field label={label}>
      {(ids) => (
        <Popover
          open={open}
          onOpenChange={setOpen}
          className="w-80"
          trigger={
            <button type="button" id={ids.id} className="control flex min-h-12 items-center justify-between gap-3 text-start">
              {value.source === "upload" && <style>{fontFaces(value)}</style>}
              {googleHref && <link rel="stylesheet" href={googleHref} />}
              <span className="truncate text-lg" style={{ fontFamily: fontStack(value) }}>
                {value.name}
              </span>
              <ChevronDown size={16} className="shrink-0 text-dim" aria-hidden />
            </button>
          }
        >
          <style>{FACES}</style>
          <Input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search fonts" aria-label="Search fonts" />
          <div className="mt-2 max-h-72 overflow-y-auto">
            {KINDS.map((kind) => {
              const fonts = BUNDLED_FONTS.filter((font) => font.kind === kind && font.name.toLowerCase().includes(search));
              return fonts.length ? (
                <div key={kind} className="mb-2">
                  <p className="px-2.5 py-1 text-xs text-dim">{KIND_LABELS[kind]}</p>
                  <ul>{fonts.map(({ name }) => row({ source: "bundled", name, url: "" }))}</ul>
                </div>
              ) : null;
            })}
            {!search && (
              <div>
                <p className="px-2.5 py-1 text-xs text-dim">Already on the visitor’s device</p>
                <ul>{Object.keys(SYSTEM_FONTS).map((name) => row({ source: "system", name, url: "" }))}</ul>
              </div>
            )}
            {search && !BUNDLED_FONTS.some((font) => font.name.toLowerCase().includes(search)) && (
              <p className="px-2.5 py-2 text-sm text-dim">Not one of the built-in fonts. Try it as a Google font below.</p>
            )}
          </div>
          <form
            className="mt-2 grid gap-1.5 border-t pt-3"
            onSubmit={(event) => {
              event.preventDefault();
              event.stopPropagation();
              const name = google.trim();
              if (name) choose({ source: "google", name, url: "" });
            }}
          >
            <Field label="Any Google font" help="Loads from Google, which then sees your visitors’ IP addresses.">
              {(fieldIds) => (
                <div className="flex gap-2">
                  <Input {...fieldIds} value={google} onChange={(event) => setGoogle(event.target.value)} placeholder="Exact name" />
                  <Button type="submit" disabled={!google.trim()}>
                    Use
                  </Button>
                </div>
              )}
            </Field>
          </form>
          <Button
            icon={Upload}
            size="sm"
            className="mt-3 w-full"
            onClick={async () => {
              setOpen(false);
              const [file] = await pick({ accept: "font" });
              if (file) onChange({ source: "upload", name: file.name.replace(/\.\w+$/, ""), url: file.src });
            }}
          >
            Use my own font file
          </Button>
        </Popover>
      )}
    </Field>
  );
}
