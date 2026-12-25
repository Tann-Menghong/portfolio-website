import type { Metadata } from "next";
import { BackupSettings } from "@/admin/settings/backup";
import { requireOwner } from "@/server/auth";

export const metadata: Metadata = { title: "Backup" };

export default async function BackupPage() {
  await requireOwner();
  return <BackupSettings />;
}
