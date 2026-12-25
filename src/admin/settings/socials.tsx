"use client";

import { Plus, Trash2 } from "lucide-react";
import { Button, IconButton } from "@/admin/ui/button";
import { Input, Select } from "@/admin/ui/form";
import { DragHandle, Sortable, SortableItem } from "@/admin/ui/sortable";
import { SOCIAL_PLATFORMS, type SocialLink, type SocialPlatform } from "@/lib/content/site";
import { newId } from "@/lib/id";
import { BrandIcon, PLATFORM_NAMES } from "@/site/ui/icon";

const HOSTS: Partial<Record<SocialPlatform, RegExp>> = {
  github: /github\.com/, linkedin: /linkedin\.com/, x: /(^|\.)(x|twitter)\.com/, instagram: /instagram\.com/, facebook: /facebook\.com|(^|\.)fb\.com/,
  youtube: /youtube\.com|youtu\.be/, tiktok: /tiktok\.com/, telegram: /(^|\.)t\.me|telegram\.me/, whatsapp: /wa\.me|whatsapp\.com/, threads: /threads\.(net|com)/,
  bluesky: /bsky\.app/, mastodon: /mastodon|mstdn/, discord: /discord\.(gg|com)/, dribbble: /dribbble\.com/, behance: /behance\.net/, figma: /figma\.com/,
  codepen: /codepen\.io/, gitlab: /gitlab\.com/, stackoverflow: /stackoverflow\.com/, devto: /(^|\.)dev\.to/, medium: /medium\.com/, substack: /substack\.com/,
  spotify: /spotify\.com/,
};

/** Which site an address belongs to, if it's one with its own icon. */
export function platformOf(url: string): SocialPlatform | null {
  const host = url.trim().toLowerCase().replace(/^https?:\/\//, "").split(/[/?#]/)[0];
  return (Object.keys(HOSTS) as SocialPlatform[]).find((platform) => HOSTS[platform]?.test(host)) ?? null;
}

const PLATFORMS = SOCIAL_PLATFORMS.map((value) => ({ value, label: PLATFORM_NAMES[value] }));

export function SocialsInput({ value, onChange }: { value: SocialLink[]; onChange: (links: SocialLink[]) => void }) {
  const change = (id: string, next: Partial<SocialLink>) => onChange(value.map((link) => (link.id === id ? { ...link, ...next } : link)));
  return (
    <div>
      {value.length > 0 && (
        <Sortable items={value} idOf={(link) => link.id} onReorder={onChange}>
          <ul className="mb-3 grid gap-2">
            {value.map((link) => {
              const name = link.label || PLATFORM_NAMES[link.platform];
              return (
                <SortableItem key={link.id} id={link.id} className="flex items-start gap-1 rounded-control border bg-panel p-1.5 ps-0.5">
                  {(handle) => (
                    <>
                      <DragHandle {...handle} label={`Move ${name}`} />
                      <span className="grid h-10 w-7 shrink-0 place-items-center">
                        <BrandIcon platform={link.platform} size={18} />
                      </span>
                      <span className="grid min-w-0 flex-1 gap-1.5 sm:grid-cols-[11rem_minmax(0,1fr)]">
                        <Select
                          aria-label="Site"
                          options={PLATFORMS}
                          value={link.platform}
                          onChange={(event) => change(link.id, { platform: event.target.value as SocialPlatform })}
                        />
                        <Input
                          aria-label={`${name} address`}
                          value={link.url}
                          onChange={(event) => {
                            const url = event.target.value;
                            const platform = platformOf(url);
                            change(link.id, platform ? { url, platform } : { url });
                          }}
                          placeholder="Paste the address of your page"
                          inputMode="url"
                          autoCapitalize="none"
                          spellCheck={false}
                        />
                        {link.platform === "website" && (
                          <Input
                            aria-label="Name of the site"
                            value={link.label}
                            onChange={(event) => change(link.id, { label: event.target.value })}
                            placeholder="Name of the site"
                            className="sm:col-start-2"
                          />
                        )}
                      </span>
                      <IconButton icon={Trash2} label={`Remove ${name}`} tone="danger" onClick={() => onChange(value.filter((other) => other.id !== link.id))} />
                    </>
                  )}
                </SortableItem>
              );
            })}
          </ul>
        </Sortable>
      )}
      <Button icon={Plus} onClick={() => onChange([...value, { id: newId(), platform: "website", url: "", label: "" }])}>
        Add link
      </Button>
    </div>
  );
}
