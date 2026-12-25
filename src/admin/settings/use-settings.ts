"use client";

import { useState } from "react";
import { toast } from "sonner";
import { useRun } from "@/admin/use-run";
import { useSaveKey } from "@/admin/use-save-key";
import { useUnsaved } from "@/admin/use-unsaved";
import { saveSettings, type Editable, type SettingsChange } from "@/server/actions/settings";

/** Settings while they're being edited. Only what changed is sent, so two open tabs don't undo each other. */
export function useSettings<T extends Partial<Editable>>(initial: T) {
  const [value, setValue] = useState(initial);
  const [stored, setStored] = useState(initial);
  const { busy, run } = useRun();
  const changes = compare(value, stored);
  const dirty = Object.keys(changes).length > 0;
  useUnsaved(dirty);

  const save = () =>
    run(
      () => saveSettings(changes),
      (saved) => {
        const next = { ...stored, ...saved };
        setStored(next);
        // Anything typed while this was on its way stays, and still counts as unsaved.
        setValue((current) => (current === value ? next : current));
        toast.success("Saved.");
      },
    );

  useSaveKey(() => {
    if (dirty && !busy) save();
  });

  return {
    value,
    dirty,
    busy,
    save,
    discard: () => setValue(stored),
    set: <Group extends keyof T>(group: Group, change: Partial<T[Group]>) =>
      setValue((current) => ({ ...current, [group]: { ...current[group], ...change } })),
  };
}

function compare<T extends Partial<Editable>>(value: T, stored: T): SettingsChange {
  const changes: Record<string, unknown> = {};
  for (const [group, fields] of Object.entries(value)) {
    const before = stored[group as keyof T] as Record<string, unknown>;
    const changed = Object.entries(fields as Record<string, unknown>).filter(([name, next]) => next !== before[name]);
    if (changed.length) changes[group] = Object.fromEntries(changed);
  }
  return changes as SettingsChange;
}
