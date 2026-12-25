import type { Metadata } from "next";
import { CodeSettings } from "@/admin/settings/code";
import { requireOwner } from "@/server/auth";
import { getSite } from "@/server/content";

export const metadata: Metadata = { title: "Code and privacy" };

export default async function CodePage() {
  await requireOwner();
  const { advanced } = await getSite();
  return <CodeSettings advanced={advanced} />;
}
