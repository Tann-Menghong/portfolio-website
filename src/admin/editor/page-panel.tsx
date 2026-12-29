"use client";

import { LockInput } from "@/admin/fields/lock";
import { AddressInput, SeoFields } from "@/admin/fields/seo";
import { Field, Input, Segmented, Switch } from "@/admin/ui/form";
import { pageSummary } from "@/lib/content/sections";
import type { Site } from "@/lib/content/site";
import { newId } from "@/lib/id";
import { cleanPath, followsTitle, siteHost } from "@/lib/text";
import type { PageDraft } from "@/server/actions/pages";
import type { Doc } from "./state";

type Update = (change: (doc: Doc) => Doc, tag?: string) => void;

const inMenu = (doc: Doc) => doc.design.header.links.some((link) => link.href === `/${doc.page.slug}`);

export function withMenuLink(doc: Doc, show: boolean): Doc {
  const { header } = doc.design;
  const href = `/${doc.page.slug}`;
  if (show === inMenu(doc)) return doc;
  const links = show ? [...header.links, { id: newId(), label: doc.page.title, href, newTab: false }] : header.links.filter((link) => link.href !== href);
  return { ...doc, design: { ...doc.design, header: { ...header, links } } };
}

/** Moves the page, along with the links to it in the menu and footer. */
function withSlug(doc: Doc, slug: string): Doc {
  const [from, to] = [`/${doc.page.slug}`, `/${slug}`];
  const move = <T extends { href: string }>(links: T[]) => (links.some((l) => l.href === from) ? links.map((l) => (l.href === from ? { ...l, href: to } : l)) : links);
  const { header, footer } = doc.design;
  const [top, bottom] = [move(header.links), move(footer.links)];
  const moved = top !== header.links || bottom !== footer.links;
  return {
    page: { ...doc.page, slug },
    design: moved ? { ...doc.design, header: { ...header, links: top }, footer: { ...footer, links: bottom } } : doc.design,
  };
}

function withTitle(doc: Doc, title: string): Doc {
  const { page } = doc;
  // Until a page is public, its address simply follows its name.
  const follows = page.status === "draft" && followsTitle(page.slug, page.title, cleanPath);
  const next = follows && cleanPath(title) ? withSlug(doc, cleanPath(title)) : doc;
  return { ...next, page: { ...next.page, title } };
}

export function PagePanel({ doc, onUpdate, site }: { doc: Doc; onUpdate: Update; site: Site }) {
  const { page } = doc;
  const home = page.slug === "";
  const set = (change: Partial<PageDraft>, tag?: string) => onUpdate((d) => ({ ...d, page: { ...d.page, ...change } }), tag);
  // What a password protects isn't quoted anywhere.
  const summary = page.lock ? "" : pageSummary(page.sections);
  const { name, role } = site.identity;
  const siteTitle = site.seo.title || (role ? `${name}, ${role}` : name);

  return (
    <div className="grid gap-5 p-4">
      <Field label="Name" help="Shown in the browser tab.">
        {(ids) => <Input {...ids} value={page.title} onChange={(event) => onUpdate((d) => withTitle(d, event.target.value), "title")} maxLength={120} />}
      </Field>
      {home ? (
        <p className="rounded-control bg-sunken px-3.5 py-2.5 text-sm text-dim">
          This is your home page, the first thing visitors see. To use another page instead, open its menu in Pages.
        </p>
      ) : (
        <>
          <Field label="Address" help="If you change it, the old address keeps working.">
            {(ids) => <AddressInput {...ids} prefix="/" parts value={page.slug} onChange={(slug) => slug && onUpdate((d) => withSlug(d, slug))} />}
          </Field>
          <div className="grid gap-1.5">
            <span className="text-sm font-medium">Visibility</span>
            <Segmented
              label="Visibility"
              value={page.status}
              onChange={(status) => set({ status: status as PageDraft["status"] })}
              options={[
                { value: "draft", label: "Only me" },
                { value: "published", label: "Everyone" },
              ]}
            />
          </div>
        </>
      )}
      <LockInput value={page.lock} onChange={(lock) => set({ lock })} help={`Visitors only see ${home ? "your name" : "the page’s name"} until they enter it.`} />
      <Switch label="Show in the menu" checked={inMenu(doc)} onChange={(show) => onUpdate((d) => withMenuLink(d, show))} />
      <hr />
      <h2 className="font-semibold">Search and sharing</h2>
      <SeoFields
        value={page.seo}
        onChange={(change) => onUpdate((d) => ({ ...d, page: { ...d.page, seo: { ...d.page.seo, ...change } } }), `seo.${Object.keys(change)[0]}`)}
        fallback={{
          title: home ? siteTitle : `${page.title || "Untitled"} – ${name}`,
          description: home ? site.seo.description || summary : summary || site.seo.description,
        }}
        address={`${siteHost(site.seo.siteUrl)}${home ? "" : `/${page.slug}`}`}
        locked={page.lock !== ""}
      />
    </div>
  );
}
