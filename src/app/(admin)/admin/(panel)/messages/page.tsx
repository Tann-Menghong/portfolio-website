import type { Metadata } from "next";
import Link from "next/link";
import { Inbox } from "@/admin/messages/inbox";
import { PageHeader } from "@/admin/ui/layout";
import { requireOwner } from "@/server/auth";
import { getSite } from "@/server/content";
import { emailConfigured, notificationAddress } from "@/server/email";
import { listForms, listMessages } from "@/server/forms";

export const metadata: Metadata = { title: "Messages" };

export default async function MessagesPage({ searchParams }: PageProps<"/admin/messages">) {
  await requireOwner();
  const { box, form: chosen } = await searchParams;
  const archived = box === "archived";
  const form = typeof chosen === "string" ? chosen : "";
  const [messages, forms, site] = await Promise.all([listMessages(archived, form), listForms(), getSite()]);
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
      <Inbox messages={messages} archived={archived} forms={forms} form={form} />
    </>
  );
}
