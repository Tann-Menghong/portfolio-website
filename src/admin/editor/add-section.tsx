"use client";

import clsx from "clsx";
import { Search } from "lucide-react";
import { useState } from "react";
import { Input } from "@/admin/ui/form";
import { Dialog } from "@/admin/ui/overlay";
import { createSection, SECTION_TYPES, SECTIONS, type Section, type SectionType } from "@/lib/content/sections";
import { Wireframe } from "./wireframes";

const GROUPS = [...new Set(SECTION_TYPES.map((type) => SECTIONS[type].group))];

/** How well a kind of section fits what was typed: 0 is best, null is not at all. */
function rank(type: SectionType, query: string): number | null {
  const { label, description, group, search = "" }: { label: string; description: string; group: string; search?: string } = SECTIONS[type];
  const words = query.toLowerCase().split(/\s+/);
  const levels = [label, `${label} ${search}`, `${label} ${search} ${description} ${group}`];
  const level = levels.findIndex((level) => words.every((word) => level.toLowerCase().includes(word)));
  return level < 0 ? null : level;
}

/** The best matches first, and otherwise in the usual order. */
const search = (query: string) =>
  SECTION_TYPES.map((type) => ({ type, rank: rank(type, query) }))
    .filter((entry) => entry.rank !== null)
    .sort((a, b) => a.rank! - b.rank!)
    .map((entry) => entry.type);

export function AddSection({ open, onOpenChange, onAdd }: { open: boolean; onOpenChange: (open: boolean) => void; onAdd: (section: Section) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Add a section" wide>
      <Choices onAdd={onAdd} />
    </Dialog>
  );
}

/** Inside the dialog, so that the search starts empty each time it opens. */
function Choices({ onAdd }: { onAdd: (section: Section) => void }) {
  const [typed, setTyped] = useState("");
  const query = typed.trim();
  const found = query ? search(query) : [];

  return (
    <>
      <form
        className="sticky top-0 z-10 -mx-5 bg-panel px-5 pt-0.5 pb-3"
        onSubmit={(event) => {
          event.preventDefault();
          if (found.length) onAdd(createSection(found[0]));
        }}
      >
        <div className="relative">
          <Search size={16} className="pointer-events-none absolute inset-y-0 start-3 my-auto text-dim" aria-hidden />
          <Input
            type="search"
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            placeholder="Search, for instance “prices” or “map”"
            aria-label="Search sections"
            className="ps-9"
          />
        </div>
      </form>
      {query ? (
        <div aria-live="polite" className="pt-1">
          {found.length ? (
            <Kinds types={found} onAdd={onAdd} best={found[0]} />
          ) : (
            <p className="py-6 text-center text-dim">No section matches “{query}”. “Text” and “Columns” hold almost anything.</p>
          )}
        </div>
      ) : (
        <div className="grid gap-7 pt-1">
          {GROUPS.map((group) => (
            <section key={group}>
              <h3 className="mb-2.5 text-sm font-medium text-dim">{group}</h3>
              <Kinds types={SECTION_TYPES.filter((type) => SECTIONS[type].group === group)} onAdd={onAdd} />
            </section>
          ))}
        </div>
      )}
    </>
  );
}

/** `best` is the one that the Enter key adds while searching. */
function Kinds({ types, onAdd, best }: { types: SectionType[]; onAdd: (section: Section) => void; best?: SectionType }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {types.map((type) => (
        <li key={type}>
          <button
            type="button"
            onClick={() => onAdd(createSection(type))}
            className={clsx(
              "flex h-full w-full items-start gap-3.5 rounded-control border p-2.5 text-start transition-colors hover:border-brand hover:bg-brand-soft",
              type === best && "border-brand",
            )}
          >
            <span className="w-24 shrink-0 overflow-hidden rounded-[4px] border">
              <Wireframe type={type} />
            </span>
            <span className="min-w-0">
              <span className="block font-medium">{SECTIONS[type].label}</span>
              <span className="block text-sm leading-snug text-dim">{SECTIONS[type].description}</span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
