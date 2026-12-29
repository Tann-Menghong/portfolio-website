"use client";

import clsx from "clsx";
import { Search, Star, X } from "lucide-react";
import { useId, useState, type KeyboardEvent } from "react";
import { useLibrary } from "@/admin/library";
import { Button, IconButton } from "@/admin/ui/button";
import { Input, labelledButton } from "@/admin/ui/form";
import { Popover } from "@/admin/ui/overlay";
import { DragHandle, Sortable, SortableItem } from "@/admin/ui/sortable";
import { Icon, ICONS } from "@/site/ui/icon";

/** Short words added one at a time. Enter or a comma adds; Backspace removes the last. */
export function TagsInput({
  value,
  onChange,
  placeholder = "Type and press Enter",
  suggestions = [],
  id,
}: {
  value: string[];
  onChange: (tags: string[]) => void;
  placeholder?: string;
  suggestions?: string[];
  id?: string;
}) {
  const [draft, setDraft] = useState("");
  const listId = useId();

  function add(text: string) {
    const fresh = text
      .split(",")
      .map((tag) => tag.trim())
      .filter((tag) => tag && !value.includes(tag));
    if (fresh.length) onChange([...value, ...new Set(fresh)]);
    setDraft("");
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      add(draft);
    } else if (event.key === "Backspace" && !draft && value.length) {
      onChange(value.slice(0, -1));
    }
  }

  return (
    <div className="control flex flex-wrap items-center gap-1.5 !p-1.5 focus-within:border-transparent focus-within:outline-2 focus-within:-outline-offset-1 focus-within:outline-brand">
      {value.map((tag) => (
        <span key={tag} className="flex min-h-7 items-center gap-0.5 rounded-[5px] bg-sunken ps-2 text-sm">
          {tag}
          <button type="button" onClick={() => onChange(value.filter((t) => t !== tag))} aria-label={`Remove ${tag}`} className="grid size-7 place-items-center rounded text-dim hover:text-danger">
            <X size={13} aria-hidden />
          </button>
        </span>
      ))}
      <input
        id={id}
        value={draft}
        list={listId}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={onKeyDown}
        onBlur={() => add(draft)}
        onPaste={(event) => {
          const text = event.clipboardData.getData("text");
          if (!text.includes(",")) return;
          event.preventDefault();
          add(draft + text);
        }}
        placeholder={value.length ? "" : placeholder}
        className="min-h-7 min-w-28 flex-1 bg-transparent px-1.5 text-base outline-none"
      />
      <datalist id={listId}>
        {suggestions.filter((tag) => !value.includes(tag)).map((tag) => <option key={tag} value={tag} />)}
      </datalist>
    </div>
  );
}

export function IconInput({ value, onChange, id }: { value: string; onChange: (icon: string) => void; id?: string }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const names = Object.keys(ICONS).filter((name) => name.includes(query.trim().toLowerCase()));
  const choose = (name: string) => {
    onChange(name);
    setOpen(false);
  };
  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
      className="w-72"
      trigger={
        <button type="button" {...labelledButton(id)} className="control flex items-center gap-2.5 text-start">
          {value ? <Icon name={value} size={18} /> : null}
          <span className={value ? "capitalize" : "text-dim"}>{value || "None"}</span>
        </button>
      }
    >
      <div className="relative">
        <Search size={15} className="pointer-events-none absolute inset-y-0 start-3 my-auto text-dim" aria-hidden />
        <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search icons" aria-label="Search icons" className="ps-9" />
      </div>
      <div className="mt-2 grid max-h-56 grid-cols-6 gap-1 overflow-y-auto p-0.5">
        <IconButton icon={X} label="No icon" onClick={() => choose("")} aria-pressed={!value} />
        {names.map((name) => (
          <IconButton key={name} icon={ICONS[name]} label={name} tone="ink" aria-pressed={value === name} onClick={() => choose(name)} />
        ))}
      </div>
    </Popover>
  );
}

/** A number with what stands before and after it, such as a currency or a unit. An empty box is null. */
export function NumberInput({
  value,
  onChange,
  before,
  after,
  ...ids
}: {
  value: number | null;
  onChange: (value: number | null) => void;
  before?: string;
  after?: string;
  id?: string;
  "aria-describedby"?: string;
}) {
  return (
    <div className="flex items-center gap-2">
      {before && <span className="shrink-0 text-dim">{before}</span>}
      <Input
        {...ids}
        type="number"
        step="any"
        value={value ?? ""}
        onChange={(event) => {
          const next = event.target.valueAsNumber;
          onChange(Number.isFinite(next) ? next : null);
        }}
        className="max-w-40"
      />
      {after && <span className="shrink-0 text-dim">{after}</span>}
    </div>
  );
}

export function RatingInput({ label, value, onChange }: { label: string; value: number; onChange: (stars: number) => void }) {
  const name = useId();
  return (
    <div role="radiogroup" aria-label={label} className="-ms-1.5 flex items-center">
      {[1, 2, 3, 4, 5].map((stars) => (
        <label
          key={stars}
          className={clsx(
            "grid size-9 cursor-pointer place-items-center rounded-control hover:bg-sunken has-focus-visible:outline-2 has-focus-visible:outline-brand",
            stars <= value ? "text-brand" : "text-dim",
          )}
        >
          <input type="radio" name={name} checked={value === stars} onChange={() => onChange(stars)} aria-label={`${stars} of 5`} className="sr-only" />
          <Star size={20} fill={stars <= value ? "currentColor" : "none"} aria-hidden />
        </label>
      ))}
      {value > 0 && (
        <Button size="sm" variant="ghost" onClick={() => onChange(0)} className="ms-1">
          Clear
        </Button>
      )}
    </div>
  );
}

/** Chosen projects first, in the order they'll appear; tick others to add them. */
export function ProjectsInput({ value, onChange }: { value: string[]; onChange: (ids: string[]) => void }) {
  const { projects } = useLibrary();
  const chosen = value.flatMap((id) => projects.find((project) => project.id === id) ?? []);
  const rest = projects.filter((project) => !value.includes(project.id));
  const row = "flex min-h-10 items-center gap-2.5 text-sm";
  const box = ({ id, title, status }: (typeof projects)[number], checked: boolean) => (
    <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 py-2">
      <input
        type="checkbox"
        checked={checked}
        onChange={() => onChange(checked ? value.filter((other) => other !== id) : [...value, id])}
        className="size-4 shrink-0 accent-brand"
      />
      <span className="truncate">{title}</span>
      {status === "draft" && <span className="ms-auto text-xs text-dim">Draft</span>}
    </label>
  );
  if (!projects.length) return <p className="text-sm text-dim">You haven’t added any projects yet.</p>;
  return (
    <div className="rounded-control border">
      {chosen.length > 0 && (
        <Sortable items={chosen} idOf={(project) => project.id} onReorder={(next) => onChange(next.map((project) => project.id))}>
          <ul className={clsx(rest.length > 0 && "border-b")}>
            {chosen.map((project) => (
              <SortableItem key={project.id} id={project.id} className={clsx(row, "bg-panel ps-1 pe-3")}>
                {(handle) => (
                  <>
                    <DragHandle {...handle} label={`Move ${project.title}`} />
                    {box(project, true)}
                  </>
                )}
              </SortableItem>
            ))}
          </ul>
        </Sortable>
      )}
      <ul>
        {rest.map((project) => (
          <li key={project.id} className={clsx(row, "ps-9 pe-3")}>
            {box(project, false)}
          </li>
        ))}
      </ul>
    </div>
  );
}
