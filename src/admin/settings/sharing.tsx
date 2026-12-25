"use client";

import { useSyncExternalStore } from "react";
import { ImageInput } from "@/admin/fields/pictures";
import { SeoFields } from "@/admin/fields/seo";
import { Field, Input } from "@/admin/ui/form";
import { Panel } from "@/admin/ui/layout";
import type { SiteSeo } from "@/lib/content/site";
import { siteHost } from "@/lib/text";
import { SettingsForm } from "./form";
import { useSettings } from "./use-settings";

const never = () => () => {};
/** Where the admin is open right now, unless that's only reachable from this computer. */
const currentAddress = () => (/^(localhost|127\.|\[::1\]|10\.|192\.168\.)/.test(location.hostname) ? "" : location.origin);

/** `title` and `picture` are what the site uses when nothing else is given. */
export function SharingSettings({ seo, title, picture }: { seo: SiteSeo; title: string; picture: string }) {
  const form = useSettings({ seo });
  const value = form.value.seo;
  const set = (change: Partial<SiteSeo>) => form.set("seo", change);
  const here = useSyncExternalStore(never, currentAddress, () => "");

  return (
    <SettingsForm form={form}>
      <Panel title="Site address">
        <Field label="Address" help="Search engines, shared links and the feed need the full address of your site.">
          {(ids) => (
            <Input
              {...ids}
              value={value.siteUrl}
              onChange={(event) => set({ siteUrl: event.target.value })}
              placeholder="https://example.com"
              inputMode="url"
              autoCapitalize="none"
              spellCheck={false}
              className="max-w-md"
            />
          )}
        </Field>
        {here && here !== value.siteUrl && (
          <p className="mt-2 text-sm">
            This page is at {here}.{" "}
            <button type="button" onClick={() => set({ siteUrl: here })} className="font-medium text-brand-text hover:underline">
              Use that address
            </button>
          </p>
        )}
      </Panel>

      <Panel title="Search and shared links">
        <p className="mb-5 max-w-prose text-dim">For the home page, and for pages that don’t have their own yet.</p>
        <SeoFields
          value={{ title: value.title, description: value.description, image: value.image, hidden: !value.indexable }}
          onChange={({ hidden, ...change }) => set({ ...change, ...(hidden === undefined ? {} : { indexable: !hidden }) })}
          fallback={{ title, description: "", picture }}
          address={siteHost(value.siteUrl)}
        />
      </Panel>

      <Panel title="Browser icon">
        <Field label="Icon" help="Shown in browser tabs and bookmarks. Use a square image. Without one, your initial is drawn in your colors.">
          {(ids) => (
            <div className="max-w-xs">
              <ImageInput id={ids.id} value={value.favicon} onChange={(favicon) => set({ favicon })} />
            </div>
          )}
        </Field>
      </Panel>
    </SettingsForm>
  );
}
