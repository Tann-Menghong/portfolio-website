"use client";

import { Dialog } from "@/admin/ui/overlay";
import { createSection, SECTION_TYPES, SECTIONS, type Section } from "@/lib/content/sections";
import { Wireframe } from "./wireframes";

const GROUPS = [...new Set(SECTION_TYPES.map((type) => SECTIONS[type].group))];

export function AddSection({ open, onOpenChange, onAdd }: { open: boolean; onOpenChange: (open: boolean) => void; onAdd: (section: Section) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Add a section" wide>
      <div className="grid gap-7">
        {GROUPS.map((group) => (
          <section key={group}>
            <h3 className="mb-2.5 text-sm font-medium text-dim">{group}</h3>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {SECTION_TYPES.filter((type) => SECTIONS[type].group === group).map((type) => (
                <li key={type}>
                  <button
                    type="button"
                    onClick={() => onAdd(createSection(type))}
                    className="flex h-full w-full items-start gap-3.5 rounded-control border p-2.5 text-start transition-colors hover:border-brand hover:bg-brand-soft"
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
          </section>
        ))}
      </div>
    </Dialog>
  );
}
