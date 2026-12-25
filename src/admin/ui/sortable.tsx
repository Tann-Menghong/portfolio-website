"use client";

import {
  closestCenter, DndContext, KeyboardSensor, PointerSensor, TouchSensor, useSensor, useSensors, type DragEndEvent,
} from "@dnd-kit/core";
import { restrictToParentElement, restrictToVerticalAxis } from "@dnd-kit/modifiers";
import {
  arrayMove, rectSortingStrategy, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import clsx from "clsx";
import { GripVertical } from "lucide-react";
import { useId, type ComponentPropsWithoutRef, type ReactNode } from "react";

/** Drag to reorder with a mouse, a finger, or the keyboard (Space, then arrow keys). */
export function Sortable<T>({
  items,
  idOf,
  onReorder,
  grid = false,
  children,
}: {
  items: T[];
  idOf: (item: T) => string;
  onReorder: (items: T[]) => void;
  grid?: boolean;
  children: ReactNode;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const ids = items.map(idOf);

  function onDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return;
    const [from, to] = [ids.indexOf(String(active.id)), ids.indexOf(String(over.id))];
    if (from >= 0 && to >= 0) onReorder(arrayMove(items, from, to));
  }

  return (
    <DndContext
      id={useId()}
      sensors={sensors}
      collisionDetection={closestCenter}
      modifiers={grid ? [restrictToParentElement] : [restrictToVerticalAxis, restrictToParentElement]}
      onDragEnd={onDragEnd}
    >
      <SortableContext items={ids} strategy={grid ? rectSortingStrategy : verticalListSortingStrategy}>
        {children}
      </SortableContext>
    </DndContext>
  );
}

type Handle = ComponentPropsWithoutRef<"button">;

export function SortableItem({
  id,
  className,
  as: Tag = "li",
  children,
}: {
  id: string;
  className?: string;
  as?: "li" | "div";
  children: (handle: Handle) => ReactNode;
}) {
  const { setNodeRef, setActivatorNodeRef, attributes, listeners, transform, transition, isDragging } = useSortable({ id });
  const handle = { ref: setActivatorNodeRef, ...attributes, ...listeners } as Handle;
  return (
    <Tag
      ref={setNodeRef as never}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={clsx(className, isDragging && "relative z-10 shadow-pop")}
    >
      {children(handle)}
    </Tag>
  );
}

export function DragHandle({ label, className, ...rest }: { label: string; className?: string } & Handle) {
  return (
    <button
      type="button"
      {...rest}
      aria-label={label}
      className={clsx("grid h-9 w-6 shrink-0 cursor-grab touch-none place-items-center rounded text-dim hover:text-ink active:cursor-grabbing", className)}
    >
      <GripVertical size={16} aria-hidden />
    </button>
  );
}
