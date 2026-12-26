"use client";

import { ChevronDown, Image as ImageIcon, WandSparkles } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { artVars } from "@/admin/art-vars";
import { ColorInput } from "@/admin/fields/color";
import { FieldForm } from "@/admin/fields/form";
import { useMediaPicker } from "@/admin/media/shared";
import { Button } from "@/admin/ui/button";
import { Segmented } from "@/admin/ui/form";
import { counterpart } from "@/lib/theme/color";
import { artPairs, toneTokens } from "@/lib/theme/css";
import type { Look } from "@/lib/theme/looks";
import { ART_STYLES, type ArtStyle, type Palette, type Theme } from "@/lib/theme/schema";
import { Pattern } from "@/site/art/art";
import { CODE_FIELDS, MODE_FIELDS, SHAPE_FIELDS, SPACE_FIELDS, TYPE_FIELDS } from "./design-fields";
import { FontPicker } from "./font-picker";
import { Looks } from "./looks";
import { colorsOf } from "./picture-colors";

type Mode = "light" | "dark";
type Change = (change: Partial<Theme>, tag?: string) => void;

type Props = { theme: Theme; onChange: Change; mode: Mode; onMode: (mode: Mode) => void };

export function DesignPanel({ looks, onLooks, ...design }: Props & { looks: Look[]; onLooks: (looks: Look[]) => void }) {
  const { theme, onChange, onMode } = design;
  const set = (name: string, value: unknown) => onChange({ [name]: value }, name);
  const form = (fields: Parameters<typeof FieldForm>[0]["fields"]) => <FieldForm fields={fields} value={theme} onChange={set} />;
  return (
    <div>
      <Group title="Look" open>
        <Looks
          theme={theme}
          looks={looks}
          onLooks={onLooks}
          onChange={(change) => {
            onChange(change);
            // Shows a whole look in the mode it was made for.
            if (change.mode) onMode(change.mode === "dark" ? "dark" : "light");
          }}
        />
      </Group>
      <Group title="Colors">
        <Colors {...design} />
      </Group>
      <Group title="Fonts">
        <div className="grid gap-5">
          <FontPicker label="Headings" value={theme.headingFont} onChange={(headingFont) => onChange({ headingFont })} />
          <FontPicker label="Text" value={theme.bodyFont} onChange={(bodyFont) => onChange({ bodyFont })} />
          {form(TYPE_FIELDS)}
        </div>
      </Group>
      <Group title="Buttons, corners and cards">{form(SHAPE_FIELDS)}</Group>
      <Group title="Spacing and movement">{form(SPACE_FIELDS)}</Group>
      <Group title="Artwork">
        <ArtStyles theme={theme} onChange={(art) => onChange({ art })} />
      </Group>
      <Group title="Light and dark">{form(MODE_FIELDS)}</Group>
      <Group title="Custom CSS">{form(CODE_FIELDS)}</Group>
    </div>
  );
}

function Group({ title, open, children }: { title: string; open?: boolean; children: ReactNode }) {
  return (
    <details open={open} className="group border-b">
      <summary className="flex min-h-12 list-none items-center justify-between px-4 font-medium hover:bg-sunken [&::-webkit-details-marker]:hidden">
        {title}
        <ChevronDown size={17} className="text-dim transition-transform group-open:rotate-180" aria-hidden />
      </summary>
      <div className="px-4 pt-1.5 pb-5">{children}</div>
    </details>
  );
}

const ROLES: { role: keyof Palette; label: string; help: string }[] = [
  { role: "bg", label: "Page", help: "The background of every page" },
  { role: "text", label: "Text", help: "Headings and paragraphs" },
  { role: "accent", label: "Accent", help: "Buttons, links and artwork" },
  { role: "support", label: "Support", help: "A softer partner for the accent" },
  { role: "highlight", label: "Highlight", help: "A spark of contrast in the artwork" },
];

function Colors({ theme, onChange, mode, onMode }: Props) {
  const pick = useMediaPicker();
  const [reading, setReading] = useState(false);
  const palette = theme[mode];
  const other = mode === "light" ? "dark" : "light";

  async function fromPicture() {
    const [picture] = await pick({ accept: "image" });
    if (!picture) return;
    setReading(true);
    const colors = await colorsOf(picture.src).catch(() => null);
    setReading(false);
    if (colors) onChange(colors);
    else toast.error("Couldn’t read the colors of that picture. Try another one.");
  }

  return (
    <div className="grid gap-4">
      <Segmented
        label="Which colors to edit"
        value={mode}
        onChange={(value) => onMode(value as Mode)}
        options={[
          { value: "light", label: "Light mode" },
          { value: "dark", label: "Dark mode" },
        ]}
      />
      <ul className="grid gap-3">
        {ROLES.map(({ role, label, help }) => (
          <li key={role}>
            <ColorInput
              // Remounts when switching modes, so a half-typed code never carries over.
              key={mode}
              label={label}
              help={help}
              value={palette[role]}
              onChange={(color) => onChange({ [mode]: { ...palette, [role]: color } }, `${mode}.${role}`)}
            />
          </li>
        ))}
      </ul>
      {!theme.modeToggle && theme.mode !== "auto" && theme.mode !== mode && (
        <p className="rounded-control bg-sunken px-3 py-2 text-sm text-dim">
          Visitors only see {theme.mode} mode at the moment. You can change that further down, in Light and dark.
        </p>
      )}
      {notesFor(palette).map((note) => (
        <p key={note} className="rounded-control bg-sunken px-3 py-2 text-sm text-dim">
          {note}
        </p>
      ))}
      <div className="flex flex-wrap gap-2">
        <Button size="sm" icon={ImageIcon} busy={reading} onClick={fromPicture}>
          Take from a picture
        </Button>
        <Button size="sm" icon={WandSparkles} onClick={() => onChange({ [mode]: counterpart(theme[other]) })}>
          Match to my {other} colors
        </Button>
      </div>
    </div>
  );
}

/** Says what the site does when a combination would be hard to read. */
function notesFor(palette: Palette): string[] {
  const { text, accent, link } = toneTokens("plain", palette);
  return [
    text !== palette.text && "Text in this color would be hard to read on this page color, so visitors see it darker or lighter.",
    accent !== palette.accent && "The accent is too close to the page color to stand out, so buttons use another of your colors here.",
    accent === palette.accent && link !== accent && "Links use a stronger shade of the accent, so small text stays readable.",
  ].filter((note) => note !== false);
}

const ART_NAMES: Record<ArtStyle, string> = { tiles: "Tiles", weave: "Weave", arcs: "Arcs", bars: "Bars", dots: "Dots", waves: "Waves" };

function ArtStyles({ theme, onChange }: { theme: Theme; onChange: (art: ArtStyle) => void }) {
  const pairs = useMemo(() => artPairs(theme), [theme]);
  return (
    <>
      <p className="mb-3 text-sm text-dim">Drawn in your colors for anything that has no picture yet.</p>
      <ul className="grid grid-cols-2 gap-2.5" style={artVars(theme)}>
        {ART_STYLES.map((style) => (
          <li key={style}>
            <button type="button" aria-pressed={theme.art === style} onClick={() => onChange(style)} className="group block w-full text-start text-sm">
              <span className="block aspect-4/3 overflow-hidden rounded-control outline-offset-2 [&>svg]:block [&>svg]:size-full group-hover:outline-2 group-hover:outline-line-strong group-aria-pressed:outline-2 group-aria-pressed:outline-brand">
                <Pattern seed={ART_NAMES[style]} style={style} pairs={pairs} />
              </span>
              <span className="mt-1 block">{ART_NAMES[style]}</span>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
