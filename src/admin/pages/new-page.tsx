"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/admin/ui/button";
import { Field, Input } from "@/admin/ui/form";
import { Dialog } from "@/admin/ui/overlay";
import { useRun } from "@/admin/use-run";
import { TEMPLATES } from "@/lib/content/templates";
import { createPage } from "@/server/actions/pages";

/** Name a page, pick a starting point, and go straight to editing it. */
export function NewPageDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const router = useRouter();
  const { busy, run } = useRun();
  const [title, setTitle] = useState("");
  const [template, setTemplate] = useState(TEMPLATES[0].id);

  const create = () => run(() => createPage({ title, template }), ({ id }) => router.push(`/admin/editor/${id}`));

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="New page"
      footer={
        <>
          <Button onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button variant="primary" busy={busy} onClick={create}>
            Create page
          </Button>
        </>
      }
    >
      <form
        className="grid gap-5"
        onSubmit={(event) => {
          event.preventDefault();
          create();
        }}
      >
        <Field label="Name" help="You can change it later. Only you see the page until you publish it.">
          {(ids) => (
            <Input {...ids} value={title} onChange={(event) => setTitle(event.target.value)} placeholder={TEMPLATES.find((t) => t.id === template)?.title} autoFocus />
          )}
        </Field>
        <fieldset>
          <legend className="mb-1.5 text-sm font-medium">Start from</legend>
          <div className="grid gap-1.5">
            {TEMPLATES.map(({ id, label, description }) => (
              <label
                key={id}
                className="flex cursor-pointer items-start gap-3 rounded-control border px-3.5 py-2.5 has-checked:border-brand has-checked:bg-brand-soft has-focus-visible:outline-2 has-focus-visible:outline-brand"
              >
                <input type="radio" name="template" value={id} checked={template === id} onChange={() => setTemplate(id)} className="mt-1 size-4 accent-brand outline-none" />
                <span>
                  <span className="block font-medium">{label}</span>
                  <span className="block text-sm text-dim">{description}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <button type="submit" hidden />
      </form>
    </Dialog>
  );
}
