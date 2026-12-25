"use client";

import { FileInput, ImageInput } from "@/admin/fields/pictures";
import { Field, Input, Switch } from "@/admin/ui/form";
import { Panel } from "@/admin/ui/layout";
import { RESUME_PATH, type Identity } from "@/lib/content/site";
import { SettingsForm } from "./form";
import { SocialsInput } from "./socials";
import { useSettings } from "./use-settings";

export function ProfileSettings({ identity }: { identity: Identity }) {
  const form = useSettings({ identity });
  const value = form.value.identity;
  const set = (change: Partial<Identity>) => form.set("identity", change);

  return (
    <SettingsForm form={form}>
      <Panel title="About you">
        <div className="grid gap-6 sm:grid-cols-[13rem_minmax(0,1fr)]">
          <Field label="Photo" help={value.photo ? undefined : "A hero section with the Photo layout shows it."}>
            {(ids) => <ImageInput id={ids.id} value={value.photo} onChange={(photo) => set({ photo })} />}
          </Field>
          <div className="grid content-start gap-5">
            <Field label="Name">
              {(ids) => <Input {...ids} value={value.name} onChange={(event) => set({ name: event.target.value })} maxLength={80} autoComplete="name" />}
            </Field>
            <Field label="What you do">
              {(ids) => <Input {...ids} value={value.role} onChange={(event) => set({ role: event.target.value })} maxLength={120} placeholder="Product designer" />}
            </Field>
            <Field label="Where you’re based">
              {(ids) => <Input {...ids} value={value.location} onChange={(event) => set({ location: event.target.value })} maxLength={120} placeholder="City, country" />}
            </Field>
          </div>
        </div>
      </Panel>

      <Panel title="How to reach you">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Public email" optional help="Shown in contact sections. Leave it empty to be reached through the form only.">
            {(ids) => <Input {...ids} type="email" value={value.email} onChange={(event) => set({ email: event.target.value })} autoComplete="email" />}
          </Field>
          <Field label="Phone" optional>
            {(ids) => <Input {...ids} type="tel" value={value.phone} onChange={(event) => set({ phone: event.target.value })} autoComplete="tel" />}
          </Field>
          <Field
            label="Résumé"
            optional
            help={value.resume ? `Any button can link to ${RESUME_PATH}. Replace the file here and those links stay right.` : "A PDF works best. You can then link any button to it."}
          >
            {(ids) => <FileInput id={ids.id} value={value.resume} onChange={(resume) => set({ resume })} />}
          </Field>
        </div>
      </Panel>

      <Panel title="Social links">
        <SocialsInput value={value.socials} onChange={(socials) => set({ socials })} />
      </Panel>

      <Panel title="Availability">
        <div className="grid gap-5">
          <Switch
            label="Available for work"
            help="A hero section can show one of these notes above its headline."
            checked={value.available}
            onChange={(available) => set({ available })}
          />
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Note when available">
              {(ids) => <Input {...ids} value={value.availableText} onChange={(event) => set({ availableText: event.target.value })} maxLength={120} />}
            </Field>
            <Field label="Note when booked">
              {(ids) => <Input {...ids} value={value.unavailableText} onChange={(event) => set({ unavailableText: event.target.value })} maxLength={120} />}
            </Field>
          </div>
        </div>
      </Panel>
    </SettingsForm>
  );
}
