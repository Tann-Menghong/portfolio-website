"use client";

import { Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/admin/ui/button";
import { Field, Input } from "@/admin/ui/form";
import { Badge, Panel } from "@/admin/ui/layout";
import { useRun } from "@/admin/use-run";
import type { Advanced } from "@/lib/content/site";
import { testEmail } from "@/server/actions/settings";
import { SettingsForm } from "./form";
import { useSettings } from "./use-settings";

export function ContactSettings({ advanced, publicEmail, emailReady }: { advanced: Advanced; publicEmail: string; emailReady: boolean }) {
  const form = useSettings({ advanced });
  const { busy, run } = useRun();

  return (
    <SettingsForm form={form}>
      <Panel title="Email notifications" action={<Badge tone={emailReady ? "good" : "neutral"}>{emailReady ? "On" : "Not set up"}</Badge>}>
        <div className="grid gap-5">
          <p className="max-w-prose text-dim">
            Messages from your contact form always arrive under Messages.{" "}
            {emailReady ? "A copy is also sent by email, and replying to it answers the visitor." : "To get a copy by email as well, connect a mail server:"}
          </p>
          {!emailReady && (
            <ol className="grid max-w-prose list-decimal gap-2 ps-5">
              <li>Look up the SMTP address and password of your mail provider.</li>
              <li>
                Add them to the environment variables of your server or host:
                <pre className="mt-2 overflow-x-auto rounded-control bg-sunken px-3 py-2 font-mono text-sm">
                  {"SMTP_URL=smtps://user:password@smtp.example.com:465\nMAIL_FROM=you@example.com"}
                </pre>
              </li>
              <li>Restart the site, then come back here to send a test.</li>
            </ol>
          )}
          <Field label="Send messages to" help={publicEmail ? "Left empty, they go to your public email address." : "Only you can see this address."}>
            {(ids) => (
              <Input
                {...ids}
                type="email"
                value={form.value.advanced.notifyEmail}
                onChange={(event) => form.set("advanced", { notifyEmail: event.target.value })}
                placeholder={publicEmail || "you@example.com"}
                className="max-w-md"
              />
            )}
          </Field>
          {emailReady && (
            <Button
              icon={Send}
              busy={busy}
              disabled={form.dirty}
              onClick={() => run(testEmail, ({ to }) => void toast.success(`Sent to ${to}. It may take a minute to arrive.`))}
              className="justify-self-start"
            >
              {form.dirty ? "Save first to send a test" : "Send a test email"}
            </Button>
          )}
        </div>
      </Panel>
    </SettingsForm>
  );
}
