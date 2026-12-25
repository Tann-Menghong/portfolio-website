"use client";

import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Button } from "@/admin/ui/button";
import { Field, Input, PasswordInput } from "@/admin/ui/form";
import { Panel } from "@/admin/ui/layout";
import { useConfirm } from "@/admin/ui/overlay";
import { useRun } from "@/admin/use-run";
import { changeEmail, changePassword, signOutOthers } from "@/server/actions/account";

export function AccountSettings({ email, others }: { email: string; /** Other devices that are signed in. */ others: number }) {
  return (
    <div className="grid gap-5">
      <EmailForm key={email} current={email} />
      <PasswordForm email={email} />
      <Devices others={others} />
    </div>
  );
}

function AccountForm({ title, children, onSubmit }: { title: string; children: ReactNode; onSubmit: () => void }) {
  return (
    <Panel title={title}>
      <form
        className="grid max-w-md gap-5"
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit();
        }}
      >
        {children}
      </form>
    </Panel>
  );
}

function EmailForm({ current }: { current: string }) {
  const [email, setEmail] = useState(current);
  const [password, setPassword] = useState("");
  const { busy, run } = useRun();
  const changed = email.trim().toLowerCase() !== current;
  return (
    <AccountForm title="Sign-in email" onSubmit={() => run(() => changeEmail({ email, password }), "Your sign-in email is changed.")}>
      <Field label="Email" help="Only used to sign in. It isn’t shown on your site.">
        {(ids) => <Input {...ids} type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="username" required />}
      </Field>
      {changed && (
        <Field label="Your password" help="To make sure it’s you.">
          {(ids) => <PasswordInput {...ids} value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" required />}
        </Field>
      )}
      <Button type="submit" variant="primary" busy={busy} disabled={!changed} className="justify-self-start">
        Change email
      </Button>
    </AccountForm>
  );
}

function PasswordForm({ email }: { email: string }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const { busy, run } = useRun();
  return (
    <AccountForm
      title="Password"
      onSubmit={() =>
        run(
          () => changePassword({ current, next }),
          () => {
            setCurrent("");
            setNext("");
            toast.success("Password changed. Your other devices are signed out.");
          },
        )
      }
    >
      {/* Tells password managers which login this belongs to. */}
      <input type="text" name="username" value={email} autoComplete="username" readOnly hidden />
      <Field label="Current password">
        {(ids) => <PasswordInput {...ids} value={current} onChange={(event) => setCurrent(event.target.value)} autoComplete="current-password" required />}
      </Field>
      <Field label="New password" help="At least 10 characters. A short sentence works well.">
        {(ids) => <PasswordInput {...ids} value={next} onChange={(event) => setNext(event.target.value)} autoComplete="new-password" minLength={10} maxLength={200} required />}
      </Field>
      <Button type="submit" variant="primary" busy={busy} disabled={!current || !next} className="justify-self-start">
        Change password
      </Button>
    </AccountForm>
  );
}

function Devices({ others }: { others: number }) {
  const { busy, run } = useRun();
  const confirm = useConfirm();
  return (
    <Panel title="Signed-in devices">
      <p className="text-dim">
        {others ? `You’re signed in on this device and ${others === 1 ? "one other" : `${others} others`}.` : "You’re only signed in on this device."}
      </p>
      {others > 0 && (
        <Button
          busy={busy}
          className="mt-4"
          onClick={async () => {
            const sure = await confirm({ title: "Sign out everywhere else?", body: "Your other devices will have to sign in again. This one stays signed in.", action: "Sign them out" });
            if (sure) run(signOutOthers, "Your other devices are signed out.");
          }}
        >
          Sign out everywhere else
        </Button>
      )}
    </Panel>
  );
}
