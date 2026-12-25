import type { Metadata } from "next";
import Link from "next/link";
import { Inbox } from "@/admin/messages/inbox";
import { PageHeader } from "@/admin/ui/layout";
import { listMessages } from "@/server/admin";
import { requireOwner } from "@/server/auth";
import { getSite } from "@/server/content";
import { emailConfigured, notificationAddress } from "@/server/email";

export const metadata: Metadata = { title: "Messages" };

export default async function MessagesPage({ searchParams }: PageProps<"/admin/messages">) {
  await requireOwner();
  const archived = (await searchParams).box === "archived";
  const [messages, site] = await Promise.all([listMessages(archived), getSite()]);
  const to = emailConfigured() && notificationAddress(site);
  return (
    <>
      <PageHeader
        title="Messages"
        note={
          <>
            {to ? `New messages are also emailed to ${to}. ` : "New messages only show up here for now. "}
            <Link href="/admin/settings/contact" className="text-brand-text hover:underline">
              {to ? "Change this" : "Get them by email too"}
            </Link>
          </>
        }
      />
      <Inbox messages={messages} archived={archived} />
    </>
  );
}
