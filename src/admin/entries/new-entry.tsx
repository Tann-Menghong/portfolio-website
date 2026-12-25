"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/admin/ui/button";
import { Field, Input } from "@/admin/ui/form";
import { Dialog } from "@/admin/ui/overlay";
import { useRun } from "@/admin/use-run";
import type { Result } from "@/server/auth";

/** Asks for a name, saves a draft under it and opens the full form. */
export function NewEntryDialog({
  noun,
  label,
  placeholder,
  open,
  onOpenChange,
  create,
  path,
}: {
  noun: string;
  label: string;
  placeholder: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  create: (name: string) => Promise<Result<{ id: string }>>;
  /** Where the form lives, without the id. */
  path: string;
}) {
  const router = useRouter();
  const { busy, run } = useRun();
  const [name, setName] = useState("");
  const submit = () => run(() => create(name), ({ id }) => router.push(`${path}/${id}`));

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={`New ${noun}`}
      footer={
        <>
          <Button onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button variant="primary" busy={busy} disabled={!name.trim()} onClick={submit}>
            Create {noun}
          </Button>
        </>
      }
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (name.trim() && !busy) submit();
        }}
      >
        <Field label={label} help={`You can change it later. Only you see the ${noun} until you publish it.`}>
          {(ids) => <Input {...ids} value={name} onChange={(event) => setName(event.target.value)} placeholder={placeholder} maxLength={160} autoFocus />}
        </Field>
      </form>
    </Dialog>
  );
}
