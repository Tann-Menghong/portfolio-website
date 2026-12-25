"use client";

import { useActionState, useState } from "react";
import { Button } from "@/admin/ui/button";
import { Field, Input, PasswordInput } from "@/admin/ui/form";
import { signIn, type SignInState } from "@/server/actions/account";

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<SignInState, FormData>(signIn, {});
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  return (
    <form action={action} className="mt-7 grid gap-5">
      <input type="hidden" name="next" value={next} />
      <Field label="Email">
        {(ids) => (
          <Input {...ids} name="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required autoFocus />
        )}
      </Field>
      <Field label="Password">
        {(ids) => (
          <PasswordInput {...ids} name="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
        )}
      </Field>
      {state.error && (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      )}
      <Button type="submit" variant="primary" busy={pending} className="justify-self-start">
        Sign in
      </Button>
      <details className="text-sm text-dim">
        <summary className="w-fit underline decoration-line-strong underline-offset-4 hover:text-ink">Forgot your password?</summary>
        <p className="mt-2">
          On the computer or server that runs this site, open a terminal in its folder and run{" "}
          <code className="rounded bg-sunken px-1.5 py-0.5 font-mono text-xs text-ink">npm run admin:reset</code>. It lets you choose a new one.
        </p>
      </details>
    </form>
  );
}
