import type { Metadata } from "next";
import { ContactSettings } from "@/admin/settings/contact";
import { requireOwner } from "@/server/auth";
import { getSite } from "@/server/content";
import { emailConfigured } from "@/server/email";

export const metadata: Metadata = { title: "Contact form" };

export default async function ContactPage() {
  await requireOwner();
  const { advanced, identity } = await getSite();
  return <ContactSettings advanced={advanced} publicEmail={identity.email} emailReady={emailConfigured()} />;
}
