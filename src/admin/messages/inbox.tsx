"use client";

import clsx from "clsx";
import { Archive, ArrowLeft, Inbox as InboxIcon, MailOpen, Reply, Sheet, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useEffectEvent, useOptimistic } from "react";
import { buttonClass, IconButton } from "@/admin/ui/button";
import { Select } from "@/admin/ui/form";
import { Empty } from "@/admin/ui/layout";
import { useConfirm } from "@/admin/ui/overlay";
import { When } from "@/admin/ui/when";
import { useRun } from "@/admin/use-run";
import type { Answer } from "@/lib/forms";
import { gistOf, senderOf } from "@/lib/messages";
import { truncate } from "@/lib/text";
import { deleteMessages, setMessages } from "@/server/actions/messages";

export type Message = {
  id: string;
  name: string;
  email: string;
  subject: string;
  body: string;
  /** Empty for the contact section. */
  form: string;
  answers: Answer[] | null;
  status: "new" | "read" | "archived";
  /** Milliseconds */
  createdAt: number;
};

const BASE = "/admin/messages";

/** The list on one side and the open message on the other; one at a time on a phone. */
export function Inbox({ messages, archived, forms, form }: { messages: Message[]; archived: boolean; forms: { id: string; name: string }[]; form: string }) {
  const openId = useSearchParams().get("open");
  const router = useRouter();
  const [rows, predict] = useOptimistic(messages);
  const { run } = useRun();
  const confirm = useConfirm();
  const open = rows.find((message) => message.id === openId);

  // What is shown is part of the address, so the browser's back button closes a message.
  const query = (values: { archived?: boolean; form?: string; open?: string | null }) => {
    const { archived: box, form: of, open: id } = { archived, form, ...values };
    const text = new URLSearchParams({ ...(box && { box: "archived" }), ...(of && { form: of }), ...(id && { open: id }) }).toString();
    return text && `?${text}`;
  };
  const show = (id: string | null) => window.history.pushState(null, "", `${BASE}${query({ open: id })}`);

  const mark = (id: string, status: Message["status"], done?: string) =>
    run(() => {
      const leaves = (status === "archived") !== archived;
      predict(leaves ? rows.filter((message) => message.id !== id) : rows.map((message) => (message.id === id ? { ...message, status } : message)));
      return setMessages([id], status);
    }, done);

  const readOpened = useEffectEvent(() => {
    if (open?.status === "new") mark(open.id, "read");
  });
  useEffect(() => {
    if (openId) readOpened();
  }, [openId]);

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2">
        <nav aria-label="Mailboxes" className="me-auto flex gap-1">
          {[
            { label: "Inbox", href: `${BASE}${query({ archived: false })}`, current: !archived },
            { label: "Archived", href: `${BASE}${query({ archived: true })}`, current: archived },
          ].map(({ label, href, current }) => (
            <Link
              key={label}
              href={href}
              aria-current={current ? "page" : undefined}
              className="flex min-h-9 items-center rounded-control px-3 text-sm font-medium text-dim hover:text-ink aria-[current=page]:bg-brand-soft aria-[current=page]:text-brand-text"
            >
              {label}
            </Link>
          ))}
        </nav>
        {(forms.length > 1 || form) && (
          <Select
            aria-label="Show messages from"
            value={form}
            onChange={(event) => router.push(`${BASE}${query({ form: event.target.value })}`)}
            options={[{ value: "", label: "All forms" }, ...forms.map(({ id, name }) => ({ value: id, label: name }))]}
            className="w-auto max-w-56 !min-h-9 text-sm"
          />
        )}
        {rows.length > 0 && (
          <a href={`/api/messages${query({})}`} download className={buttonClass({ size: "sm" })} title="All of these messages, for Excel, Numbers or Google Sheets">
            <Sheet size={15} aria-hidden /> Spreadsheet
          </a>
        )}
      </div>

      <div className="rounded-panel border bg-panel">
        {!rows.length ? (
          <Empty title={archived ? "Nothing archived" : "No messages"}>
            {archived ? "Messages you archive are kept here." : "When someone fills in one of your forms, it appears here."}
          </Empty>
        ) : (
          <div className="lg:grid lg:min-h-[32rem] lg:grid-cols-[20rem_minmax(0,1fr)]">
            <ul className={clsx("divide-y lg:max-h-[calc(100dvh-13rem)] lg:overflow-y-auto", open && "max-lg:hidden")}>
              {rows.map((message) => {
                const unread = message.status === "new";
                return (
                  <li key={message.id} className="first:[&>button]:rounded-t-panel lg:first:[&>button]:rounded-se-none">
                    <button
                      type="button"
                      onClick={() => show(message.id)}
                      aria-current={message.id === openId || undefined}
                      className="grid w-full grid-cols-[minmax(0,1fr)_auto] gap-x-3 px-4 py-3 text-start hover:bg-sunken/60 aria-[current]:bg-brand-soft"
                    >
                      <span className={clsx("flex items-center gap-2", unread && "font-semibold")}>
                        {unread && (
                          <span className="size-2 shrink-0 rounded-full bg-brand">
                            <span className="sr-only">Unread</span>
                          </span>
                        )}
                        <span className="truncate">{senderOf(message)}</span>
                      </span>
                      <span className="text-sm text-dim">
                        <When at={message.createdAt} />
                      </span>
                      <span className="col-span-2 truncate text-sm text-dim">{gistOf(message)}</span>
                    </button>
                  </li>
                );
              })}
            </ul>

            {open ? (
              <article className="min-w-0 lg:border-s">
                <div className="flex items-center gap-1 border-b px-2 py-2 sm:px-3">
                  <IconButton icon={ArrowLeft} label="Back to the list" onClick={() => show(null)} className="lg:hidden" />
                  {open.email && (
                    <a href={replyTo(open)} className={buttonClass({ variant: "primary", size: "sm" }, "lg:ms-1.5")}>
                      <Reply size={16} aria-hidden /> Reply
                    </a>
                  )}
                  <span className="ms-auto flex gap-1">
                    <IconButton
                      icon={MailOpen}
                      label="Mark as unread"
                      onClick={() => {
                        mark(open.id, "new");
                        show(null);
                      }}
                      className={archived ? "hidden" : undefined}
                    />
                    <IconButton
                      icon={archived ? InboxIcon : Archive}
                      label={archived ? "Move to the inbox" : "Archive"}
                      onClick={() => {
                        mark(open.id, archived ? "read" : "archived", archived ? "Back in the inbox." : "Archived.");
                        show(null);
                      }}
                    />
                    <IconButton
                      icon={Trash2}
                      label="Delete"
                      tone="danger"
                      onClick={async () => {
                        const sure = await confirm({ title: "Delete this message?", body: "This can’t be undone.", action: "Delete message", danger: true });
                        if (!sure) return;
                        run(() => {
                          predict(rows.filter((message) => message.id !== open.id));
                          return deleteMessages([open.id]);
                        }, "Message deleted.");
                        show(null);
                      }}
                    />
                  </span>
                </div>
                <div className="px-4 py-5 sm:px-6">
                  <h2 className="text-xl font-semibold break-words">{open.subject || open.form || `Message from ${open.name}`}</h2>
                  {(open.name || open.email) && (
                    <p className="mt-1.5 break-words text-dim">
                      {open.name}
                      {open.name && open.email && ", "}
                      {open.email && (
                        <a href={`mailto:${open.email}`} className="text-brand-text hover:underline">
                          {open.email}
                        </a>
                      )}
                    </p>
                  )}
                  <p className="text-sm text-dim">
                    <When at={open.createdAt} exact />
                  </p>
                  {open.answers ? (
                    <dl className="mt-6 grid max-w-prose gap-4">
                      {open.answers.map(({ id, label, value }) => (
                        <div key={id}>
                          <dt className="text-sm text-dim">{label}</dt>
                          <dd className="break-words whitespace-pre-wrap">
                            {/^https?:\/\//.test(value) ? (
                              <a href={value} target="_blank" rel="noopener noreferrer" className="text-brand-text hover:underline">
                                {value}
                              </a>
                            ) : (
                              value || <span className="text-dim">No answer</span>
                            )}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  ) : (
                    <p className="mt-6 max-w-prose break-words whitespace-pre-wrap">{open.body}</p>
                  )}
                </div>
              </article>
            ) : (
              <p className="grid place-items-center p-6 text-dim max-lg:hidden lg:border-s">Choose a message to read it.</p>
            )}
          </div>
        )}
      </div>
    </>
  );
}

/** Opens the owner's own mail app with the message quoted. */
function replyTo({ name, email, subject, form, body }: Message): string {
  const quote = truncate(body, 1200)
    .split("\n")
    .map((line) => `> ${line}`)
    .join("\n");
  const query = new URLSearchParams({ subject: `Re: ${subject || form || "Your message"}`, body: `\n\n${name || email} wrote:\n${quote}` });
  // Mail apps show a plus sign as it is, so spaces have to be written the other way.
  return `mailto:${email}?${query.toString().replace(/\+/g, "%20")}`;
}
