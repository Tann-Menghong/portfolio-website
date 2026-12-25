"use client";

import Link from "next/link";
import { FieldForm } from "@/admin/fields/form";
import { Switch } from "@/admin/ui/form";
import { Panel } from "@/admin/ui/layout";
import type { Field } from "@/lib/content/fields";
import type { Advanced } from "@/lib/content/site";
import { SettingsForm } from "./form";
import { useSettings } from "./use-settings";

const CODE: Field<keyof Advanced>[] = [
  { kind: "code", language: "html", name: "headHtml", label: "In the head", help: "For verification tags, analytics and other services that give you a snippet to paste.", rows: 7 },
  { kind: "code", language: "html", name: "bodyHtml", label: "At the end of the page", help: "For chat widgets and other scripts that load last.", rows: 7 },
];

export function CodeSettings({ advanced }: { advanced: Advanced }) {
  const form = useSettings({ advanced });
  return (
    <SettingsForm form={form}>
      <Panel title="Visitor counts">
        <Switch
          label="Count page views"
          help="Uses no cookies and stores nothing about the visitor: only how often each page was opened per day, and which site led there."
          checked={form.value.advanced.trackViews}
          onChange={(trackViews) => form.set("advanced", { trackViews })}
        />
      </Panel>
      <Panel title="Custom HTML">
        <p className="mb-5 max-w-prose text-dim">
          Added to every public page exactly as you write it, so only paste code you trust. For your own styles, use the CSS box in{" "}
          <Link href="/admin/design" className="text-brand-text hover:underline">
            Design
          </Link>
          .
        </p>
        <FieldForm fields={CODE} value={form.value.advanced} onChange={(name, value) => form.set("advanced", { [name]: value })} />
      </Panel>
    </SettingsForm>
  );
}
