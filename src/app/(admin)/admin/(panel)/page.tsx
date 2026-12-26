import { Check, ChevronRight, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Samples } from "@/admin/overview/samples";
import { ViewsChart } from "@/admin/overview/views-chart";
import { buttonClass } from "@/admin/ui/button";
import { Badge, PageHeader, Panel } from "@/admin/ui/layout";
import { When } from "@/admin/ui/when";
import { gistOf, senderOf } from "@/lib/messages";
import { getChecklist, getLatestMessages, getTraffic } from "@/server/admin";
import { requireOwner } from "@/server/auth";
import { getSite } from "@/server/content";

export const metadata: Metadata = { title: "Overview" };

const number = new Intl.NumberFormat("en");

export default async function OverviewPage() {
  await requireOwner();
  const [site, traffic, checklist, messages] = await Promise.all([getSite(), getTraffic(), getChecklist(), getLatestMessages()]);
  const left = checklist.steps.filter((step) => !step.done).length;
  const hasSamples = checklist.samples.projects + checklist.samples.posts > 0;

  return (
    <>
      <PageHeader title="Overview">
        <Link href="/admin/posts?new" className={buttonClass()}>
          <Plus size={16} aria-hidden /> Post
        </Link>
        <Link href="/admin/projects?new" className={buttonClass({ variant: "primary" })}>
          <Plus size={16} aria-hidden /> Project
        </Link>
      </PageHeader>

      <div className="grid gap-5">
        {left > 0 && (
          <Panel title="Finish setting up" action={<span className="text-sm text-dim">{checklist.steps.length - left} of {checklist.steps.length} done</span>} flush>
            <ul className="mt-2 border-t">
              {checklist.steps.map((step) => (
                <li key={step.title} className="border-b last:border-b-0">
                  <Link href={step.href} className="group flex items-center gap-4 px-5 py-3 hover:bg-sunken">
                    <span
                      className={
                        step.done
                          ? "grid size-6 shrink-0 place-items-center rounded-full bg-good text-panel"
                          : "size-6 shrink-0 rounded-full border-2 border-line-strong"
                      }
                    >
                      {step.done && <Check size={14} strokeWidth={3} aria-label="Done" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={step.done ? "block text-dim" : "block font-medium"}>{step.title}</span>
                      {!step.done && <span className="block text-sm text-dim">{step.text}</span>}
                    </span>
                    <ChevronRight size={18} className="shrink-0 text-dim" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>
        )}

        {hasSamples && <Samples {...checklist.samples} />}

        <Panel>
          <div className="mb-5 flex flex-wrap items-baseline gap-x-3">
            <h2 className="w-full font-semibold">Views in the last 30 days</h2>
            <p className="text-4xl leading-tight font-semibold tracking-tight">{number.format(traffic.total)}</p>
            {traffic.previous > 0 && <p className="text-dim">{number.format(traffic.previous)} in the 30 days before</p>}
          </div>
          {traffic.total > 0 ? (
            <ViewsChart days={traffic.series} />
          ) : (
            <p className="max-w-prose text-dim">
              {site.advanced.trackViews
                ? "Nobody has visited yet. Your own visits aren’t counted while you’re signed in."
                : "Counting is switched off. You can turn it on in Settings, under Code and privacy."}
            </p>
          )}
        </Panel>

        {traffic.total > 0 && (
          <div className="grid gap-5 md:grid-cols-2">
            <Ranking title="Most viewed" rows={traffic.pages.map((row) => ({ label: row.title, note: row.path, count: row.count, href: row.path }))} />
            <Ranking
              title="Where visitors come from"
              rows={traffic.referrers.map((row) => ({ label: row.host, count: row.count }))}
              empty="No other site has sent visitors in the last 30 days."
            />
          </div>
        )}

        <Panel
          title="Messages"
          action={
            messages.length > 0 && (
              <Link href="/admin/messages" className="text-sm font-medium text-brand-text hover:underline">
                All messages
              </Link>
            )
          }
          flush
        >
          {messages.length ? (
            <ul className="mt-2 border-t">
              {messages.map((message) => (
                <li key={message.id} className="border-b last:border-b-0">
                  <Link href={`/admin/messages?open=${message.id}`} className="grid gap-x-4 px-5 py-3 hover:bg-sunken sm:grid-cols-[11rem_minmax(0,1fr)_auto]">
                    <span className="flex items-center gap-2 truncate font-medium">
                      <span className="truncate">{senderOf(message)}</span>
                      {message.status === "new" && <Badge tone="brand">New</Badge>}
                    </span>
                    <span className="truncate text-dim">{gistOf(message)}</span>
                    <span className="text-sm text-dim">
                      <When at={message.createdAt.getTime()} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-5 pt-2 pb-5 text-dim">Messages from your forms will appear here.</p>
          )}
        </Panel>
      </div>
    </>
  );
}

function Ranking({
  title,
  rows,
  empty,
}: {
  title: string;
  rows: { label: string; note?: string; count: number; href?: string }[];
  empty?: string;
}) {
  const most = Math.max(...rows.map((row) => row.count), 1);
  return (
    <Panel title={title}>
      {rows.length ? (
        <ol className="grid gap-3">
          {rows.map((row) => (
            <li key={row.note ?? row.label}>
              <div className="flex items-baseline justify-between gap-4">
                {row.href ? (
                  <Link href={row.href} prefetch={false} className="truncate hover:underline" title={row.note}>
                    {row.label}
                  </Link>
                ) : (
                  <span className="truncate">{row.label}</span>
                )}
                <span className="font-medium tabular-nums">{number.format(row.count)}</span>
              </div>
              <div className="mt-1 h-1.5">
                <div className="h-full min-w-1 rounded-e-[4px] bg-chart" style={{ width: `${(row.count / most) * 100}%` }} />
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-dim">{empty}</p>
      )}
    </Panel>
  );
}
