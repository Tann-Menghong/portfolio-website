"use client";

import { ChevronDown, Copy, ImagePlus, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import clsx from "clsx";
import { useLibrary } from "@/admin/library";
import { useMediaPicker } from "@/admin/media/shared";
import { Button, IconButton } from "@/admin/ui/button";
import { Field as Row, Input, Segmented, Select, Slider, Switch, Textarea } from "@/admin/ui/form";
import { DragHandle, Sortable, SortableItem } from "@/admin/ui/sortable";
import { collectionOptions } from "@/lib/content/entry-lists";
import type { Field, FieldGroup } from "@/lib/content/fields";
import type { Edge, ImageValue, LinkValue } from "@/lib/content/values";
import { newId } from "@/lib/id";
import { ColorInput } from "./color";
import { EdgeInput } from "./edge";
import { HrefInput, LinkInput } from "./link";
import { FileInput, ImageInput, PicturesInput } from "./pictures";
import { RichInput } from "./rich";
import { IconInput, NumberInput, ProjectsInput, RatingInput, TagsInput } from "./small";

type Values = Record<string, unknown>;

/**
 * Points at one field, and at one item when the field is a list. `at` changes on every click.
 * With `quiet`, the field is shown but the cursor stays where it is.
 */
export type FieldFocus = { field: string; item?: string; at: number; quiet?: boolean };

/** Builds a form from a list of field descriptions. */
export function FieldForm({
  fields,
  value,
  onChange,
  focus,
}: {
  fields: readonly Field[];
  value: Values;
  onChange: (name: string, value: unknown) => void;
  focus?: FieldFocus | null;
}) {
  return (
    <div className="grid gap-5">
      {fields.map((field) =>
        field.when && !field.when(value) ? null : (
          <Focusable key={field.name} name={field.name} focus={focus}>
            <Control field={field} form={value} onChange={(next) => onChange(field.name, next)} focus={focus?.field === field.name ? focus : null} />
          </Focusable>
        ),
      )}
    </div>
  );
}

/** The same, in parts with a heading each. A part with nothing to show is left out. */
export function FieldGroups({ groups, ...form }: { groups: readonly FieldGroup[] } & Omit<Parameters<typeof FieldForm>[0], "fields">) {
  const shown = groups.filter((group) => group.fields.some((field) => !field.when || field.when(form.value)));
  return (
    <div className="grid gap-6">
      {shown.map(({ title, fields }) => (
        <section key={title} aria-label={title} className="grid gap-4 border-t pt-5 first:border-t-0 first:pt-0">
          <h3 className="font-semibold">{title}</h3>
          <FieldForm {...form} fields={fields} />
        </section>
      ))}
    </div>
  );
}

/** Brings a field into view when its counterpart in the preview is clicked. */
function Focusable({ name, focus, children }: { name: string; focus?: FieldFocus | null; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const mine = focus?.field === name && !focus.item ? focus.at : 0;
  const quiet = Boolean(focus?.quiet);
  useEffect(() => {
    if (!mine) return;
    const node = root.current;
    if (!node) return;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    node.scrollIntoView({ block: "center", behavior: calm ? "auto" : "smooth" });
    if (!calm) {
      const lit = { boxShadow: "0 0 0 6px var(--brand-soft)", background: "var(--brand-soft)" };
      node.animate([lit, { ...lit, offset: 0.4 }, {}], { duration: 1100, easing: "ease-out" });
    }
    if (quiet) return;
    // The rich text editor needs a moment before it can take the cursor.
    const timer = setTimeout(() => {
      const box = node.querySelector<HTMLElement>("[contenteditable=true], input:not([type=file]), textarea, select") ?? node.querySelector("button");
      box?.focus({ preventScroll: true });
    }, 60);
    return () => clearTimeout(timer);
  }, [mine, quiet]);
  return (
    <div ref={root} className="min-w-0 rounded-control">
      {children}
    </div>
  );
}

function Control({ field, form, onChange, focus }: { field: Field; /** All values, for fields that depend on another. */ form: Values; onChange: (value: unknown) => void; focus: FieldFocus | null }) {
  const library = useLibrary();
  const value = form[field.name];
  const text = typeof value === "string" ? value : "";

  switch (field.kind) {
    case "toggle":
      return <Switch label={field.label} help={field.help} checked={value === true} onChange={onChange} />;
    case "link":
      return <LinkInput label={field.label} help={field.help} value={value as LinkValue} onChange={onChange} />;
    case "list":
      return <ListInput field={field} value={(value as Values[]) ?? []} onChange={onChange} focus={focus} />;
    case "color":
      return <ColorInput label={field.label} help={field.help} value={text} onChange={onChange} />;
    case "choice":
    case "edge":
    case "rating":
    case "pictures":
      return (
        <div className="grid gap-1.5">
          <span className="text-sm font-medium">{field.label}</span>
          {field.kind === "edge" ? (
            <EdgeInput label={field.label} value={text as Edge} onChange={onChange} />
          ) : field.kind === "rating" ? (
            <RatingInput label={field.label} value={Number(value) || 0} onChange={onChange} />
          ) : field.kind === "pictures" ? (
            <PicturesInput value={(value as NonNullable<ImageValue>[]) ?? []} onChange={onChange} />
          ) : (
            <Segmented label={field.label} options={field.options} value={text} onChange={onChange} />
          )}
          {field.help && <p className="text-sm text-dim">{field.help}</p>}
        </div>
      );
    case "slider":
      return (
        <Row
          label={field.label}
          help={field.help}
          action={
            <output className="text-sm text-dim tabular-nums">
              {String(value)}
              {field.unit}
            </output>
          }
        >
          {({ id }) => (
            <Slider id={id} label={field.label} value={Number(value) || 0} onChange={onChange} min={field.min} max={field.max} step={field.step} />
          )}
        </Row>
      );
    default:
      return (
        <Row label={field.label} help={field.help}>
          {(ids) => {
            switch (field.kind) {
              case "text":
                return <Input {...ids} value={text} onChange={(event) => onChange(event.target.value)} placeholder={field.placeholder} />;
              case "date":
                return <Input {...ids} type="date" value={text} onChange={(event) => onChange(event.target.value)} />;
              case "textarea":
                return <Textarea {...ids} value={text} onChange={(event) => onChange(event.target.value)} placeholder={field.placeholder} rows={field.rows} />;
              case "code":
                return (
                  <Textarea
                    {...ids}
                    value={text}
                    onChange={(event) => onChange(event.target.value)}
                    rows={field.rows ?? 10}
                    spellCheck={false}
                    autoCapitalize="none"
                    wrap="off"
                    className="overflow-x-auto font-mono !text-[0.8125rem] leading-relaxed"
                  />
                );
              case "rich":
                return <RichInput id={ids.id} label={field.label} value={text} onChange={onChange} compact={!field.roomy} />;
              case "image":
                return <ImageInput id={ids.id} value={(value as ImageValue) ?? null} onChange={onChange} />;
              case "file":
                return <FileInput id={ids.id} value={text} onChange={onChange} />;
              case "href":
                return <HrefInput {...ids} value={text} onChange={onChange} placeholder={field.placeholder} />;
              case "select":
                return <Select {...ids} options={field.options} value={text} onChange={(event) => onChange(event.target.value)} />;
              case "tags":
                return <TagsInput id={ids.id} value={(value as string[]) ?? []} onChange={onChange} placeholder={field.placeholder} suggestions={field.suggestions} />;
              case "number":
                return <NumberInput {...ids} value={(value as number | null) ?? null} onChange={onChange} before={field.before} after={field.after} />;
              case "icon":
                return <IconInput id={ids.id} value={text} onChange={onChange} />;
              case "collection":
                return library.collections.length ? (
                  <Select
                    {...ids}
                    value={library.collections.some(({ id }) => id === text) ? text : ""}
                    onChange={(event) => onChange(event.target.value)}
                    options={[{ value: "", label: "Choose one" }, ...library.collections.map(({ id, name }) => ({ value: id, label: name }))]}
                  />
                ) : (
                  <p className="text-sm text-dim">
                    You haven’t made one yet.{" "}
                    <Link href="/admin/collections?new" className="font-medium text-brand-text underline">
                      Make a collection
                    </Link>
                  </p>
                );
              case "fromCollection": {
                const collection = library.collections.find(({ id }) => id === form.collection);
                const choices = collectionOptions(field.question, collection?.fields ?? [], collection?.tags ?? {});
                return (
                  <Select
                    {...ids}
                    options={choices}
                    // A choice about a field that is gone does nothing, like the first one.
                    value={choices.some((choice) => choice.value === text) ? text : ""}
                    onChange={(event) => onChange(event.target.value)}
                  />
                );
              }
              case "projects":
                return <ProjectsInput value={(value as string[]) ?? []} onChange={onChange} />;
              case "projectTag":
              case "postTag": {
                const tags = field.kind === "projectTag" ? library.projectTags : library.postTags;
                // A tag that is no longer used stays visible, so the choice doesn't silently change.
                const known = text && !tags.includes(text) ? [text, ...tags] : tags;
                return (
                  <Select
                    {...ids}
                    value={text}
                    onChange={(event) => onChange(event.target.value)}
                    options={[{ value: "", label: field.kind === "postTag" ? "Any tag" : "Choose a tag" }, ...known.map((tag) => ({ value: tag, label: tag }))]}
                  />
                );
              }
            }
          }}
        </Row>
      );
  }
}

type ListField = Extract<Field, { kind: "list" }>;

/** Entries that fold open one at a time, can be dragged into order, copied and removed. */
function ListInput({ field, value, onChange, focus }: { field: ListField; value: Values[]; onChange: (items: Values[]) => void; focus: FieldFocus | null }) {
  const [open, setOpen] = useState<string | null>(null);
  const [seen, setSeen] = useState(0);
  const pick = useMediaPicker();

  // A click on an entry in the preview opens the same entry here.
  if (focus?.item && focus.at !== seen) {
    setSeen(focus.at);
    setOpen(focus.item);
  }

  const idOf = (item: Values) => String(item.id);
  const full = field.max !== undefined && value.length >= field.max;
  const image = field.fields.find((f) => f.kind === "image" && f.name === field.fields[0].name);

  function add(item: Values) {
    onChange([...value, item]);
    setOpen(idOf(item));
  }

  return (
    <div className="grid gap-1.5">
      {field.label && <span className="text-sm font-medium">{field.label}</span>}
      {field.help && <p className="text-sm text-dim">{field.help}</p>}
      {value.length > 0 && (
        <Sortable items={value} idOf={idOf} onReorder={onChange}>
          <ul className="grid gap-1.5">
            {value.map((item) => {
              const id = idOf(item);
              const expanded = open === id;
              const title = field.title(item);
              return (
                <SortableItem key={id} id={id} className="rounded-control border bg-panel">
                  {(handle) => (
                    <>
                      <div className="flex items-center">
                        <DragHandle {...handle} label={`Move ${title}`} />
                        <button
                          type="button"
                          onClick={() => setOpen(expanded ? null : id)}
                          aria-expanded={expanded}
                          className="flex min-h-10 min-w-0 flex-1 items-center gap-2 pe-2.5 text-start"
                        >
                          <span className="flex-1 truncate text-sm">{title}</span>
                          {field.note && <span className="shrink-0 text-sm text-dim">{field.note(item)}</span>}
                          <ChevronDown size={16} className={clsx("shrink-0 text-dim transition-transform", expanded && "rotate-180")} aria-hidden />
                        </button>
                      </div>
                      {expanded && (
                        <Opened at={focus?.item === id ? focus.at : 0}>
                          <FieldForm
                            fields={field.fields}
                            value={item}
                            onChange={(name, next) => onChange(value.map((other) => (idOf(other) === id ? { ...other, [name]: next } : other)))}
                          />
                          <div className="mt-4 flex justify-end gap-1">
                            {!full && (
                              <IconButton
                                icon={Copy}
                                label={`Duplicate ${title}`}
                                onClick={() => {
                                  const copy = { ...item, id: newId() };
                                  const at = value.findIndex((other) => idOf(other) === id) + 1;
                                  onChange([...value.slice(0, at), copy, ...value.slice(at)]);
                                  setOpen(copy.id);
                                }}
                              />
                            )}
                            <IconButton icon={Trash2} label={`Remove ${title}`} tone="danger" onClick={() => onChange(value.filter((other) => idOf(other) !== id))} />
                          </div>
                        </Opened>
                      )}
                    </>
                  )}
                </SortableItem>
              );
            })}
          </ul>
        </Sortable>
      )}
      {!full && (
        <div className="flex flex-wrap gap-2">
          <Button size="sm" icon={Plus} onClick={() => add(field.create())}>
            Add {field.item}
          </Button>
          {image && (
            <Button
              size="sm"
              icon={ImagePlus}
              onClick={async () => {
                const images = await pick({ accept: "image", multiple: true });
                const items = images.map(({ src, alt, width, height }) => ({ ...field.create(), [image.name]: { src, alt, width, height } }));
                if (!items.length) return;
                // Empty places are filled before the list grows.
                const next = value.map((item) => (item[image.name] ? item : items.length ? { ...item, [image.name]: items.shift()![image.name] } : item));
                onChange([...next, ...items]);
              }}
            >
              Add several
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

function Opened({ at, children }: { at: number; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (at) root.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [at]);
  return (
    <div ref={root} className="border-t p-3">
      {children}
    </div>
  );
}
