"use client";

import clsx from "clsx";
import { Archive, ArrowLeft, Inbox as InboxIcon, MailOpen, Reply, Trash2 } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useEffectEvent, useOptimistic } from "react";
import { buttonClass, IconButton } from "@/admin/ui/button";
import { Empty } from "@/admin/ui/layout";
import { useConfirm } from "@/admin/ui/overlay";
import { When } from "@/admin/ui/when";
import { useRun } from "@/admin/use-run";
import { truncate } from "@/lib/text";
import { deleteMessages, setMessages } from "@/server/actions/messages";

export type Message = {
  id: string;
  name: string;
  email: string;
  subject: string;
  body: string;
  status: "new" | "read" | "archived";
  /** Milliseconds */
  createdAt: number;
};

const BASE = "/admin/messages";

/** The list on one side and the open message on the other; one at a time on a phone. */
export function Inbox({ messages, archived }: { messages: Message[]; archived: boolean }) {
  const openId = useSearchParams().get("open");
  const [rows, predict] = useOptimistic(messages);
  const { run } = useRun();
  const confirm = useConfirm();
  const open = rows.find((message) => message.id === openId);

  // The open message is part of the address, so the browser's back button closes it.
  const show = (id: string | null) => {
    const query = new URLSearchParams({ ...(archived && { box: "archived" }), ...(id && { open: id }) }).toString();
    window.history.pushState(null, "", query ? `${BASE}?${query}` : BASE);
  };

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
      <nav aria-label="Mailboxes" className="mb-4 flex gap-1">
        {[
          { label: "Inbox", href: BASE, current: !archived },
          { label: "Archived", href: `${BASE}?box=archived`, current: archived },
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

      <div className="rounded-panel border bg-panel">
        {!rows.length ? (
          <Empty title={archived ? "Nothing archived" : "No messages"}>
            {archived ? "Messages you archive are kept here." : "When someone uses your contact form, their message appears here."}
          </Empty>
        ) : (
          <div className="lg:grid lg:min-h-[32rem] lg:grid-cols-[20rem_minmax(0,1fr)]">
            <ul className={clsx("divide-y lg:max-h-[calc(100dvh-13rem)] lg:overflow-y-auto lg:border-e", open && "max-lg:hidden")}>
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
                        <span className="truncate">{message.name}</span>
                      </span>
                      <span className="text-sm text-dim">
                        <When at={message.createdAt} />
                      </span>
                      <span className="col-span-2 truncate text-sm text-dim">{message.subject || message.body}</span>
                    </button>
                  </li>
                );
              })}
            </ul>

            {open ? (
              <article className="min-w-0">
                <div className="flex items-center gap-1 border-b px-2 py-2 sm:px-3">
                  <IconButton icon={ArrowLeft} label="Back to the list" onClick={() => show(null)} className="lg:hidden" />
                  <a href={replyTo(open)} className={buttonClass({ variant: "primary", size: "sm" }, "lg:ms-1.5")}>
                    <Reply size={16} aria-hidden /> Reply
                  </a>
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
                  <h2 className="text-xl font-semibold break-words">{open.subject || `Message from ${open.name}`}</h2>
                  <p className="mt-1.5 break-words text-dim">
                    {open.name},{" "}
                    <a href={`mailto:${open.email}`} className="text-brand-text hover:underline">
                      {open.email}
                    </a>
                  </p>
                  <p className="text-sm text-dim">
                    <When at={open.createdAt} exact />
                  </p>
                  <p className="mt-6 max-w-prose break-words whitespace-pre-wrap">{open.body}</p>
                </div>
              </article>
            ) : (
              <p className="grid place-items-center p-6 text-dim max-lg:hidden">Choose a message to read it.</p>
            )}
          </div>
        )}
      </div>
    </>
  );
}

/** Opens the owner's own mail app with the message quoted. */
function replyTo({ name, email, subject, body }: Message): string {
  const quote = truncate(body, 1200)
    .split("\n")
    .map((line) => `> ${line}`)
    .join("\n");
  const query = new URLSearchParams({ subject: `Re: ${subject || "Your message"}`, body: `\n\n${name} wrote:\n${quote}` });
  // Mail apps show a plus sign as it is, so spaces have to be written the other way.
  return `mailto:${email}?${query.toString().replace(/\+/g, "%20")}`;
}
