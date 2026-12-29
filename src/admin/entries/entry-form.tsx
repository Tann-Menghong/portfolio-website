"use client";

import clsx from "clsx";
import { ArrowLeft, Copy, Ellipsis, Eye, EyeOff, SquareArrowOutUpRight, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { toast } from "sonner";
import { SeoFields } from "@/admin/fields/seo";
import { Button, buttonClass, IconButton } from "@/admin/ui/button";
import { Badge } from "@/admin/ui/layout";
import { Menu, useConfirm } from "@/admin/ui/overlay";
import { useRun } from "@/admin/use-run";
import type { SeoValue } from "@/lib/content/values";
import { followsTitle, slugify } from "@/lib/text";
import type { Result } from "@/server/auth";
import type { useEntry } from "./use-entry";

type Basics = { title: string; slug: string; status: "draft" | "published"; seo: SeoValue };

/** Until something is public, its address simply follows its name. */
export function retitled<D extends Basics>(draft: D, title: string): Partial<D> {
  const slug = slugify(title);
  const follows = draft.status === "draft" && followsTitle(draft.slug, draft.title);
  return (follows && slug ? { title, slug } : { title }) as Partial<D>;
}

/** The frame shared by the forms for projects, posts and entries: a bar of actions, the content, and details beside it. */
export function EntryForm<D extends Basics>({
  entry,
  noun,
  list,
  preview,
  address,
  scheduled = false,
  duplicate,
  remove,
  children,
  details,
  seo,
}: {
  entry: ReturnType<typeof useEntry<D>>;
  noun: string;
  list: { label: string; href: string };
  /** Shows the saved copy, whether or not it is public. Left out, like `address`, for something without a page of its own. */
  preview?: string;
  /** Where visitors find it. */
  address?: string;
  /** Published, but only from a later date. */
  scheduled?: boolean;
  duplicate: () => Promise<Result<{ id: string }>>;
  remove: () => Promise<Result>;
  children: ReactNode;
  details?: ReactNode;
  seo?: { fallback: { title: string; description: string }; site: string; locked?: boolean };
}) {
  const { draft, stored, dirty, busy, set, save } = entry;
  const router = useRouter();
  const confirm = useConfirm();
  const other = useRun();
  const isPublished = stored.status === "published";
  const waiting = busy || other.busy;

  function openPreview(preview: string) {
    // Browsers only allow a new tab right at the click, so it opens first and fills in after the save.
    const tab = window.open("", "_blank");
    const show = () => {
      if (!tab) router.push(preview);
      else if (!tab.closed) tab.location.replace(preview);
    };
    if (dirty) save({}, { done: show, failed: () => tab?.close() });
    else show();
  }

  return (
    <div className="[--bar:calc(var(--shell)+3.5rem)]">
      <div className="sticky top-(--shell) z-20 -mx-4 -mt-6 mb-6 flex min-h-14 items-center gap-1.5 border-b bg-canvas px-3 py-2 sm:-mx-8 sm:px-7 lg:-mt-9">
        <Link href={list.href} className="flex min-h-10 min-w-0 items-center gap-2 rounded-control px-2 font-medium text-dim hover:text-ink">
          <ArrowLeft size={17} className="shrink-0" aria-hidden />
          <span className="truncate">{list.label}</span>
        </Link>
        {isPublished ? scheduled && <Badge tone="brand">Scheduled</Badge> : <Badge>Draft</Badge>}
        <div className="ms-auto flex items-center gap-1.5">
          <Menu
            trigger={<IconButton icon={Ellipsis} label="More" />}
            items={[
              { label: `Duplicate ${noun}`, icon: Copy, disabled: dirty, hint: dirty ? "Save first" : undefined, onSelect: () => other.run(duplicate, ({ id }) => router.push(`${list.href}/${id}`)) },
              isPublished && {
                label: "Unpublish",
                icon: EyeOff,
                onSelect: () => save({ status: "draft" } as Partial<D>, { done: () => toast.success("Only you can see it now.") }),
              },
              "divider",
              {
                label: `Delete ${noun}`,
                icon: Trash2,
                danger: true,
                onSelect: async () => {
                  const sure = await confirm({ title: `Delete “${stored.title}”?`, body: "This can’t be undone.", action: `Delete ${noun}`, danger: true });
                  if (sure) other.run(remove);
                },
              },
            ]}
          />
          {address && isPublished && !scheduled ? (
            <a href={address} target="_blank" rel="noopener" className={buttonClass({}, "max-sm:!px-3")}>
              <SquareArrowOutUpRight size={16} aria-hidden />
              <span className="max-sm:sr-only">View</span>
            </a>
          ) : (
            preview && (
              <Button icon={Eye} disabled={waiting} onClick={() => openPreview(preview)} className="max-sm:!px-3">
                <span className="max-sm:sr-only">Preview</span>
              </Button>
            )
          )}
          {isPublished ? (
            <Button variant="primary" busy={busy} disabled={!dirty || waiting} onClick={() => save()} className="min-w-20">
              {busy ? "Saving" : dirty ? "Save" : "Saved"}
            </Button>
          ) : (
            <>
              <Button busy={busy} disabled={!dirty || waiting} onClick={() => save()} className="max-sm:hidden">
                {dirty ? "Save draft" : "Draft saved"}
              </Button>
              <Button
                variant="primary"
                disabled={waiting}
                onClick={() =>
                  save({ status: "published" } as Partial<D>, {
                    done: () =>
                      scheduled
                        ? toast.success(`Your ${noun} is scheduled.`)
                        : toast.success(`Your ${noun} is public.`, address ? { action: { label: "View", onClick: () => window.open(address, "_blank", "noopener") } } : undefined),
                  })
                }
              >
                {scheduled ? "Schedule" : "Publish"}
              </Button>
            </>
          )}
        </div>
      </div>

      <div className={clsx("grid items-start gap-5", details || seo ? "xl:grid-cols-[minmax(0,1fr)_20rem]" : "max-w-2xl")}>
        <div className="grid min-w-0 gap-5 rounded-panel border bg-panel p-4 sm:p-5">{children}</div>
        {(details || seo) && (
          <div className="grid min-w-0 gap-5">
            {details && <div className="grid gap-5 rounded-panel border bg-panel p-4 sm:p-5">{details}</div>}
            {seo && (
              <details className="group rounded-panel border bg-panel">
                <summary className="flex min-h-12 items-center justify-between px-4 font-semibold sm:px-5 [&::-webkit-details-marker]:hidden">
                  Search and sharing
                  <span className="text-sm font-normal text-dim group-open:hidden">{draft.seo.hidden || seo.locked ? "Hidden" : "Automatic"}</span>
                </summary>
                <div className="border-t p-4 sm:p-5">
                  <SeoFields
                    value={draft.seo}
                    onChange={(change) => set({ seo: { ...draft.seo, ...change } } as Partial<D>)}
                    fallback={seo.fallback}
                    address={`${seo.site}${address ?? ""}`}
                    locked={seo.locked}
                  />
                </div>
              </details>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
