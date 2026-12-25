import type { Metadata } from "next";
import { SharingSettings } from "@/admin/settings/sharing";
import { requireOwner } from "@/server/auth";
import { getSite } from "@/server/content";
import { shareImage, siteTitle } from "@/server/metadata";

export const metadata: Metadata = { title: "Search and sharing" };

export default async function SharingPage() {
  await requireOwner();
  const site = await getSite();
  // As they'd be without anything typed here.
  return <SharingSettings seo={site.seo} title={siteTitle({ ...site, seo: { ...site.seo, title: "" } })} picture={shareImage(site)} />;
}
