"use client";

import clsx from "clsx";
import { ArrowLeft, ChevronRight, Copy, Ellipsis, Eye, EyeOff, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { FieldForm, FieldGroups, type FieldFocus } from "@/admin/fields/form";
import { Button, IconButton } from "@/admin/ui/button";
import { Segmented } from "@/admin/ui/form";
import { Menu } from "@/admin/ui/overlay";
import { DragHandle, Sortable, SortableItem } from "@/admin/ui/sortable";
import type { Field } from "@/lib/content/fields";
import { SECTIONS, sectionTitle, type Section } from "@/lib/content/sections";
import type { Design } from "@/lib/content/site";
import { FOOTER_GROUPS, HEADER_GROUPS, STYLE_GROUPS } from "./design-fields";
import { FOOTER, HEADER, type Target } from "./protocol";

export type SectionTools = {
  onSelect: (target: Target | null) => void;
  onReorder: (sections: Section[]) => void;
  onAdd: () => void;
  onDuplicate: (id: string) => void;
  onRemove: (id: string) => void;
  onHide: (id: string, hidden: boolean) => void;
};

/** The page from top to bottom, header and footer included. */
export function SectionList({ sections, selected, onSelect, onReorder, onAdd, onDuplicate, onRemove, onHide }: { sections: Section[]; selected: Target | null } & SectionTools) {
  const shared = (target: Target, label: string) => (
    <button
      type="button"
      onClick={() => onSelect(target)}
      aria-current={selected === target || undefined}
      className="flex min-h-12 w-full items-center justify-between gap-2 rounded-control border bg-panel ps-4 pe-3 text-start hover:border-line-strong aria-current:border-brand"
    >
      <span>
        <span className="block text-sm font-medium">{label}</span>
        <span className="block text-xs text-dim">On every page</span>
      </span>
      <ChevronRight size={16} className="text-dim" aria-hidden />
    </button>
  );

  return (
    <div className="grid gap-2.5 p-4">
      {shared(HEADER, "Header")}
      {sections.length > 0 && (
        <Sortable items={sections} idOf={(section) => section.id} onReorder={onReorder}>
          <ul className="grid gap-1.5">
            {sections.map((section) => {
              const title = sectionTitle(section);
              const { label } = SECTIONS[section.type];
              return (
                <SortableItem
                  key={section.id}
                  id={section.id}
                  className={clsx("flex items-center rounded-control border bg-panel hover:border-line-strong", selected === section.id && "!border-brand")}
                >
                  {(handle) => (
                    <>
                      <DragHandle {...handle} label={`Move ${title}`} />
                      <button
                        type="button"
                        onClick={() => onSelect(section.id)}
                        aria-current={selected === section.id || undefined}
                        className={clsx("min-h-12 min-w-0 flex-1 text-start", section.hidden && "opacity-55")}
                      >
                        <span className="block truncate text-sm font-medium">{title}</span>
                        {(title !== label || section.hidden) && (
                          <span className="block text-xs text-dim">
                            {title !== label && label}
                            {section.hidden && (title !== label ? ", hidden" : "Hidden")}
                          </span>
                        )}
                      </button>
                      <Menu
                        trigger={<IconButton icon={Ellipsis} label={`More for ${title}`} />}
                        items={[
                          { label: "Duplicate", icon: Copy, onSelect: () => onDuplicate(section.id) },
                          section.hidden
                            ? { label: "Show", icon: Eye, onSelect: () => onHide(section.id, false) }
                            : { label: "Hide", icon: EyeOff, onSelect: () => onHide(section.id, true) },
                          "divider",
                          { label: "Delete", icon: Trash2, danger: true, onSelect: () => onRemove(section.id) },
                        ]}
                      />
                    </>
                  )}
                </SortableItem>
              );
            })}
          </ul>
        </Sortable>
      )}
      <Button icon={Plus} onClick={onAdd} className="border-dashed">
        Add a section
      </Button>
      {shared(FOOTER, "Footer")}
      {sections.length > 0 && <p className="px-1 text-sm text-dim">Click any words in the preview to change them there. Tab goes to the next text.</p>}
    </div>
  );
}

function PartHeader({ title, note, onBack, children }: { title: string; note?: string; onBack: () => void; children?: React.ReactNode }) {
  return (
    <div className="sticky top-0 z-20 flex items-center gap-1 border-b bg-panel py-2 ps-2 pe-3">
      <IconButton icon={ArrowLeft} label="Back to all sections" onClick={onBack} />
      <div className="min-w-0 flex-1">
        <h2 className="truncate font-semibold">{title}</h2>
        {note && <p className="text-xs text-dim">{note}</p>}
      </div>
      {children}
    </div>
  );
}

export function SectionForm({
  section,
  focus,
  onProps,
  onStyle,
  onSelect,
  onDuplicate,
  onRemove,
  onHide,
}: {
  section: Section;
  focus: FieldFocus | null;
  onProps: (name: string, value: unknown) => void;
  onStyle: (name: string, value: unknown) => void;
} & Pick<SectionTools, "onSelect" | "onDuplicate" | "onRemove" | "onHide">) {
  const [tab, setTab] = useState<"content" | "style">("content");
  const [seen, setSeen] = useState(focus?.at);
  // Clicking something in the preview always leads to its content.
  if (focus && focus.at !== seen) {
    setSeen(focus.at);
    setTab("content");
  }
  const { label, fields } = SECTIONS[section.type];
  return (
    <>
      <PartHeader title={label} note={section.hidden ? "Hidden from visitors" : undefined} onBack={() => onSelect(null)}>
        <IconButton
          icon={section.hidden ? EyeOff : Eye}
          label={section.hidden ? "Show this section" : "Hide this section"}
          onClick={() => onHide(section.id, !section.hidden)}
        />
        <IconButton icon={Copy} label="Duplicate this section" onClick={() => onDuplicate(section.id)} />
        <IconButton icon={Trash2} label="Delete this section" tone="danger" onClick={() => onRemove(section.id)} />
      </PartHeader>
      <div className="grid gap-5 p-4">
        <Segmented
          label="What to edit"
          value={tab}
          onChange={(value) => setTab(value as typeof tab)}
          options={[
            { value: "content", label: "Content" },
            { value: "style", label: "Style" },
          ]}
        />
        {tab === "content" ? (
          <FieldForm fields={fields as readonly Field[]} value={section.props as Record<string, unknown>} onChange={onProps} focus={focus} />
        ) : (
          <FieldGroups groups={STYLE_GROUPS} value={section.style} onChange={onStyle} />
        )}
      </div>
    </>
  );
}

export function PartForm({
  part,
  design,
  focus,
  onChange,
  onBack,
}: {
  part: "header" | "footer";
  design: Design;
  focus: FieldFocus | null;
  onChange: (name: string, value: unknown) => void;
  onBack: () => void;
}) {
  return (
    <>
      <PartHeader title={part === "header" ? "Header" : "Footer"} note="Changes show on every page" onBack={onBack} />
      <div className="p-4">
        <FieldGroups groups={part === "header" ? HEADER_GROUPS : FOOTER_GROUPS} value={design[part]} onChange={onChange} focus={focus} />
      </div>
    </>
  );
}
