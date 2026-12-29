"use client";

import { Copy, Lock } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useLibrary, type LockName } from "@/admin/library";
import { Button, IconButton } from "@/admin/ui/button";
import { Field, Input, Select } from "@/admin/ui/form";
import { Badge } from "@/admin/ui/layout";
import { Dialog } from "@/admin/ui/overlay";
import { useRun } from "@/admin/use-run";
import { SHORTEST_PASSWORD, suggestPassword } from "@/lib/locks";
import { createLock, saveLock } from "@/server/actions/locks";

/** Makes a password, or changes one. It can't be looked up later, so it stays readable while it's typed. */
export function LockDialog({ lock, onClose, onSaved }: { lock?: LockName; onClose: () => void; onSaved?: (lock: LockName) => void }) {
  const { busy, run } = useRun();
  const [name, setName] = useState(lock?.name ?? "");
  const [password, setPassword] = useState(() => (lock ? "" : suggestPassword()));
  const ready = Boolean(name.trim() && (lock ? !password || password.trim().length >= SHORTEST_PASSWORD : password.trim().length >= SHORTEST_PASSWORD));

  function submit() {
    if (!ready || busy) return;
    if (lock) {
      run(
        () => saveLock({ id: lock.id, name, password }),
        () => {
          onSaved?.({ id: lock.id, name: name.trim() });
          onClose();
          toast.success(password ? "Changed. Everyone has to enter the new password." : "Saved.");
        },
      );
    } else {
      run(
        () => createLock({ name, password }),
        ({ id }) => {
          onSaved?.({ id, name: name.trim() });
          onClose();
        },
      );
    }
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={lock ? `Change “${lock.name}”` : "New password"}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" busy={busy} disabled={!ready} onClick={submit}>
            {lock ? "Save" : "Add password"}
          </Button>
        </>
      }
    >
      <form
        className="grid gap-5"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <Field label="Who it’s for" help="Only you see this. It tells your passwords apart.">
          {(ids) => <Input {...ids} value={name} onChange={(event) => setName(event.target.value)} placeholder="Clients" maxLength={60} autoFocus />}
        </Field>
        <Field
          label={lock ? "New password" : "Password"}
          optional={Boolean(lock)}
          help={
            lock
              ? "Leave this empty to keep the current one. After a change, everyone has to enter the new one."
              : `At least ${SHORTEST_PASSWORD} characters. Copy it now: it can’t be shown again later, only replaced.`
          }
          action={
            <button type="button" onClick={() => setPassword(suggestPassword())} className="text-sm font-medium text-brand-text hover:underline">
              Suggest one
            </button>
          }
        >
          {(ids) => (
            <div className="relative">
              <Input
                {...ids}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                maxLength={200}
                className="pe-11"
              />
              {password && (
                <IconButton
                  icon={Copy}
                  label="Copy the password"
                  onClick={() =>
                    navigator.clipboard.writeText(password.trim()).then(
                      () => toast.success("Password copied."),
                      () => toast.error("Your browser didn’t allow copying. Select the password and copy it yourself."),
                    )
                  }
                  className="absolute inset-y-0 end-0.5 my-auto"
                />
              )}
            </div>
          )}
        </Field>
        {/* Lets the Enter key save, from either box. */}
        <button type="submit" hidden />
      </form>
    </Dialog>
  );
}

const NEW = "+";

/** Which password a page or project asks for, if any. */
export function LockInput({ value, onChange, help }: { value: string; onChange: (id: string) => void; /** What stays visible to everyone. */ help: string }) {
  const { locks } = useLibrary();
  // A new one is chosen before the list on this page has caught up.
  const [made, setMade] = useState<LockName | null>(null);
  const [creating, setCreating] = useState(false);
  const known = made && !locks.some(({ id }) => id === made.id) ? [...locks, made] : locks;
  const gone = value !== "" && !known.some(({ id }) => id === value);

  return (
    <>
      <Field label="Password" help={gone ? undefined : value ? help : undefined} error={gone ? "This password was deleted, so only you can open this. Choose another one, or none." : undefined}>
        {(ids) => (
          <Select
            {...ids}
            value={value}
            onChange={(event) => (event.target.value === NEW ? setCreating(true) : onChange(event.target.value))}
            options={[
              { value: "", label: "Not needed" },
              ...known.map(({ id, name }) => ({ value: id, label: name })),
              ...(gone ? [{ value, label: "Deleted password" }] : []),
              { value: NEW, label: "New password…" },
            ]}
          />
        )}
      </Field>
      {creating && (
        <LockDialog
          onClose={() => setCreating(false)}
          onSaved={(lock) => {
            setMade(lock);
            onChange(lock.id);
          }}
        />
      )}
    </>
  );
}

export function LockBadge() {
  return (
    <Badge>
      <Lock size={12} strokeWidth={2.4} className="me-1" aria-hidden />
      Password
    </Badge>
  );
}
