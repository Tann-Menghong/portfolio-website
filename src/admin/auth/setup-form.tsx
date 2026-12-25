"use client";

import { useActionState, useMemo, useState } from "react";
import { artVars, mainPalette } from "@/admin/art-vars";
import { PRESET_FONT_CSS, PresetFace } from "@/admin/preset-face";
import { Button } from "@/admin/ui/button";
import { Field, Input, PasswordInput } from "@/admin/ui/form";
import { artPairs } from "@/lib/theme/css";
import { fontStack } from "@/lib/theme/fonts";
import { PRESETS } from "@/lib/theme/presets";
import { createOwner, type SetupState } from "@/server/actions/account";
import { NamePoster } from "@/site/art/art";
import { AuthFrame } from "./frame";

export function SetupForm({ needsCode }: { needsCode: boolean }) {
  const [state, action, pending] = useActionState<SetupState, FormData>(createOwner, {});
  const [form, setForm] = useState({ name: "", role: "", email: "", password: "", code: "", preset: PRESETS[0].id });
  const set = (key: keyof typeof form) => (event: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: event.target.value }));
  const errorFor = (field: SetupState["field"]) => (state.field === field ? state.error : undefined);

  const { theme } = PRESETS.find((preset) => preset.id === form.preset) ?? PRESETS[0];
  const palette = mainPalette(theme);
  const pairs = useMemo(() => artPairs(theme), [theme]);
  const heading = {
    fontFamily: fontStack(theme.headingFont),
    fontWeight: theme.headingWeight,
    letterSpacing: `${theme.headingTracking}em`,
    textTransform: theme.headingCase,
  } as const;

  return (
    <AuthFrame
      artStyle={{ background: palette.bg, color: palette.text, ...artVars(theme) }}
      art={
        <div className="grid gap-5 p-6 lg:gap-8 lg:p-[7%]">
          <style>{PRESET_FONT_CSS}</style>
          <NamePoster name={form.name.trim() || "Your Name"} pairs={pairs} className="mx-auto w-full max-w-[min(100%,40rem)] max-lg:hidden" />
          <NamePoster name={form.name.trim() || "Your Name"} pairs={pairs} wide className="lg:hidden" />
          <div className="mx-auto w-full max-w-[40rem]" aria-hidden="true">
            <p className="text-3xl leading-tight break-words lg:text-5xl lg:leading-[1.05]" style={heading}>
              {form.name.trim() || "Your Name"}
            </p>
            {form.role.trim() && <p className="mt-2 text-lg lg:text-xl">{form.role}</p>}
          </div>
        </div>
      }
    >
      <h1 className="text-2xl font-semibold tracking-tight">Set up your portfolio</h1>
      <p className="mt-2 text-dim">Everything here can be changed later. Your site goes live as soon as you finish.</p>

      <form action={action} className="mt-7 grid gap-5">
        <Field label="Your name" error={errorFor("name")}>
          {(ids) => <Input {...ids} name="name" value={form.name} onChange={set("name")} autoComplete="name" required maxLength={80} autoFocus />}
        </Field>
        <Field label="What you do" optional>
          {(ids) => <Input {...ids} name="role" value={form.role} onChange={set("role")} placeholder="Front-end developer" maxLength={120} />}
        </Field>

        <fieldset>
          <legend className="mb-1.5 text-sm font-medium">Pick a look</legend>
          <div className="grid grid-cols-3 gap-2">
            {PRESETS.map((preset) => (
              <label
                key={preset.id}
                className="cursor-pointer overflow-hidden rounded-control border border-line-strong has-checked:outline-2 has-checked:outline-offset-1 has-checked:outline-brand has-focus-visible:outline-2 has-focus-visible:outline-offset-1 has-focus-visible:outline-brand"
              >
                <input
                  type="radio"
                  name="preset"
                  value={preset.id}
                  checked={form.preset === preset.id}
                  onChange={set("preset")}
                  className="sr-only"
                />
                <PresetFace preset={preset} />
              </label>
            ))}
          </div>
        </fieldset>

        <hr className="my-1" />

        <Field label="Email" help="For signing in. It isn’t shown on your site." error={errorFor("email")}>
          {(ids) => <Input {...ids} name="email" type="email" value={form.email} onChange={set("email")} autoComplete="email" required maxLength={200} />}
        </Field>
        <Field label="Password" help="At least 10 characters. A short sentence works well." error={errorFor("password")}>
          {(ids) => (
            <PasswordInput {...ids} name="password" value={form.password} onChange={set("password")} autoComplete="new-password" required minLength={10} maxLength={200} />
          )}
        </Field>
        <input
          type="hidden"
          name="timeZone"
          ref={(node) => {
            if (node) node.value = Intl.DateTimeFormat().resolvedOptions().timeZone;
          }}
        />
        {needsCode && (
          <Field
            label="Setup code"
            help="Printed in your server’s log, or the SETUP_CODE you chose. It proves the site is yours."
            error={errorFor("code")}
          >
            {(ids) => <Input {...ids} name="code" value={form.code} onChange={set("code")} autoComplete="off" spellCheck={false} required />}
          </Field>
        )}
        {state.error && !state.field && (
          <p role="alert" className="text-sm text-danger">
            {state.error}
          </p>
        )}
        <Button type="submit" variant="primary" busy={pending} className="mt-1 justify-self-start">
          Create my site
        </Button>
      </form>
    </AuthFrame>
  );
}
