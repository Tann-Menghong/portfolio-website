"use client";

import { Field, Input, Select, Textarea } from "@/admin/ui/form";
import { Panel } from "@/admin/ui/layout";
import type { Option } from "@/lib/content/fields";
import { LABEL_GROUPS, LABELS, type Labels, type SiteSeo } from "@/lib/content/site";
import { SettingsForm } from "./form";
import { useSettings } from "./use-settings";

export function WordingSettings({ labels, seo, languages, timeZones }: { labels: Labels; seo: SiteSeo; languages: Option[]; timeZones: Option[] }) {
  const form = useSettings({ labels, seo });
  const { value, set } = form;

  return (
    <SettingsForm form={form}>
      <Panel title="Language and dates">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Language you write in" help="Tells browsers and screen readers how to read your site, and sets how dates look. It doesn’t translate anything.">
            {(ids) => <Select {...ids} options={languages} value={value.seo.language} onChange={(event) => set("seo", { language: event.target.value })} />}
          </Field>
          <Field label="Time zone" help="Decides which day a post is dated.">
            {(ids) => <Select {...ids} options={timeZones} value={value.seo.timeZone} onChange={(event) => set("seo", { timeZone: event.target.value })} />}
          </Field>
        </div>
      </Panel>

      <p className="max-w-prose text-dim">These are the small words built into your site. Everything else is written in the page editor.</p>

      {LABEL_GROUPS.map((group) => (
        <Panel key={group.title} title={group.title}>
          <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
            {group.keys.map((key) => {
              const [where, fallback] = LABELS[key];
              const changed = value.labels[key] !== fallback;
              return (
                <Field
                  key={key}
                  label={where}
                  action={
                    changed && (
                      <button type="button" onClick={() => set("labels", { [key]: fallback })} className="text-sm font-medium text-brand-text hover:underline">
                        Reset
                      </button>
                    )
                  }
                >
                  {(ids) => {
                    const props = { ...ids, value: value.labels[key], placeholder: fallback, maxLength: 300 };
                    // Whole sentences get room to be read.
                    return fallback.length > 32 ? (
                      <Textarea {...props} rows={2} onChange={(event) => set("labels", { [key]: event.target.value })} />
                    ) : (
                      <Input {...props} onChange={(event) => set("labels", { [key]: event.target.value })} />
                    );
                  }}
                </Field>
              );
            })}
          </div>
        </Panel>
      ))}
    </SettingsForm>
  );
}
