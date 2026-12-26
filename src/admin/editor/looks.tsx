"use client";

import { Copy, Dices, Download, Ellipsis, FilePlus2, Paintbrush, Pencil, Plus, RefreshCw, Trash2 } from "lucide-react";
import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";
import { faceFonts, PRESET_FONT_CSS, PresetFace } from "@/admin/preset-face";
import { Button, IconButton } from "@/admin/ui/button";
import { Field, Input } from "@/admin/ui/form";
import { Dialog, Menu } from "@/admin/ui/overlay";
import { useRun } from "@/admin/use-run";
import { newId } from "@/lib/id";
import { slugify } from "@/lib/text";
import { googleFontsHref } from "@/lib/theme/fonts";
import { lookFile, lookOf, readLookFile, type Look } from "@/lib/theme/looks";
import { shuffledColors, shuffledFonts, shuffledLook } from "@/lib/theme/palettes";
import { PRESETS, wearing } from "@/lib/theme/presets";
import type { Theme } from "@/lib/theme/schema";
import { putLook, removeLook } from "@/server/actions/looks";

type Props = { theme: Theme; looks: Look[]; onLooks: (looks: Look[]) => void; onChange: (change: Partial<Theme>) => void };

/** Complete designs: the ones that come with the site, the owner's own, and chance. */
export function Looks({ theme, looks, onLooks, onChange }: Props) {
  const { busy, run } = useRun();
  /** What the open dialog names: a new look, or an existing one. */
  const [naming, setNaming] = useState<Look | "new" | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const googleHref = googleFontsHref(looks.map((look) => look.theme.headingFont));
  const wear = (look: { id: string; theme: Theme }) => onChange(wearing(look, theme));

  const put = (look: Look, done: string | (() => void)) =>
    run(
      () => putLook(look),
      (list) => {
        onLooks(list);
        if (typeof done === "string") toast.success(done);
        else done();
      },
    );

  async function add(picked: File | undefined) {
    if (!picked) return;
    // A look is a page of text. Anything larger is some other file.
    const look = picked.size < 200_000 ? readLookFile(await picked.text(), newId()) : null;
    if (!look) return void toast.error("That file isn’t a look. Choose one that was downloaded here or on another site like this one.");
    put(look, () => toast.success(`“${look.name}” is under Your looks now.`, { action: { label: "Use it", onClick: () => wear(look) } }));
  }

  return (
    <>
      <style>{PRESET_FONT_CSS + faceFonts(looks.map((look) => look.theme))}</style>
      {googleHref && <link rel="stylesheet" href={googleHref} />}
      <ul className="grid grid-cols-2 gap-2">
        {PRESETS.map((preset) => (
          <li key={preset.id}>
            <Face title={preset.description} chosen={theme.preset === preset.id} onClick={() => wear(preset)}>
              <PresetFace preset={preset} />
            </Face>
          </li>
        ))}
      </ul>
      <p className="mt-2.5 text-sm text-dim">Sets everything below at once. Your content and custom CSS stay as they are.</p>

      <h3 className="mt-5 text-sm font-medium">Try your luck</h3>
      <div className="mt-2 grid grid-cols-3 gap-2">
        <Button size="sm" icon={Dices} className="!px-2" onClick={() => onChange(shuffledColors())}>
          Colors
        </Button>
        <Button size="sm" icon={Dices} className="!px-2" onClick={() => onChange(shuffledFonts(theme))}>
          Fonts
        </Button>
        <Button size="sm" icon={Dices} className="!px-2" onClick={() => onChange(shuffledLook(theme))}>
          All of it
        </Button>
      </div>
      <p className="mt-2 text-sm text-dim">Press again for something else. Undo brings back what you had.</p>

      <h3 className="mt-5 text-sm font-medium">Your looks</h3>
      {looks.length > 0 && (
        <ul className="mt-2 grid grid-cols-2 gap-2">
          {looks.map((look) => (
            <li key={look.id} className="relative">
              <Face chosen={theme.preset === look.id} onClick={() => wear(look)}>
                <PresetFace preset={look} />
              </Face>
              <Menu
                trigger={
                  <IconButton
                    icon={Ellipsis}
                    label={`Options for ${look.name}`}
                    size={15}
                    className="!absolute end-1 top-1 !size-6 bg-panel/90 shadow-sm"
                  />
                }
                items={[
                  { label: "Rename", icon: Pencil, onSelect: () => setNaming(look) },
                  { label: "Replace with the current design", icon: RefreshCw, onSelect: () => put(lookOf(look.id, look.name, theme), `“${look.name}” now holds the current design.`) },
                  { label: "Duplicate", icon: Copy, onSelect: () => put({ ...look, id: newId(), name: `${look.name} copy`.slice(0, 60) }, "Look duplicated.") },
                  { label: "Download", icon: Download, onSelect: () => download(look) },
                  "divider",
                  {
                    label: "Delete",
                    icon: Trash2,
                    danger: true,
                    onSelect: () =>
                      run(
                        () => removeLook(look.id),
                        (list) => {
                          onLooks(list);
                          toast(`“${look.name}” deleted.`, { action: { label: "Put it back", onClick: () => put(look, "It’s back.") } });
                        },
                      ),
                  },
                ]}
              />
            </li>
          ))}
        </ul>
      )}
      <p className="mt-2 text-sm text-dim">
        {looks.length ? "Colors, fonts, shapes and artwork, but not your header or footer." : "Save the design as it is now, to come back to it later or to use it on another site."}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button size="sm" icon={Plus} busy={busy} onClick={() => setNaming("new")}>
          Save this look
        </Button>
        <Button size="sm" icon={FilePlus2} onClick={() => file.current?.click()}>
          Add from a file
        </Button>
        <input
          ref={file}
          type="file"
          accept=".json,application/json"
          hidden
          onChange={(event) => {
            void add(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
      </div>

      <NameDialog
        // Starts afresh for each look.
        key={naming === null ? "closed" : naming === "new" ? "new" : naming.id}
        look={naming}
        busy={busy}
        onClose={() => setNaming(null)}
        onName={(name) => {
          if (naming === "new") {
            const look = lookOf(newId(), name, theme);
            put(look, () => {
              setNaming(null);
              onChange({ preset: look.id });
            });
          } else if (naming) {
            put({ ...naming, name }, () => setNaming(null));
          }
        }}
      />
    </>
  );
}

function Face({ chosen, title, onClick, children }: { chosen: boolean; title?: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      title={title}
      aria-pressed={chosen}
      onClick={onClick}
      className="block w-full overflow-hidden rounded-control border border-line-strong outline-offset-1 aria-pressed:outline-2 aria-pressed:outline-brand"
    >
      {children}
    </button>
  );
}

function NameDialog({ look, busy, onClose, onName }: { look: Look | "new" | null; busy: boolean; onClose: () => void; onName: (name: string) => void }) {
  const [name, setName] = useState(look && look !== "new" ? look.name : "");
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (name.trim()) onName(name.trim());
  };
  return (
    <Dialog
      open={look !== null}
      onOpenChange={(open) => !open && onClose()}
      title={look === "new" ? "Save this look" : "Rename look"}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" form="look-name" variant="primary" icon={look === "new" ? Paintbrush : undefined} busy={busy} disabled={!name.trim()}>
            {look === "new" ? "Save look" : "Rename"}
          </Button>
        </>
      }
    >
      <form id="look-name" onSubmit={submit}>
        <Field label="Name">
          {(ids) => <Input {...ids} value={name} onChange={(event) => setName(event.target.value)} maxLength={60} placeholder="Summer 2027" autoFocus autoComplete="off" />}
        </Field>
      </form>
    </Dialog>
  );
}

function download(look: Look) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([lookFile(look)], { type: "application/json" }));
  link.download = `${slugify(look.name) || "look"}.json`;
  link.click();
  URL.revokeObjectURL(link.href);
}
