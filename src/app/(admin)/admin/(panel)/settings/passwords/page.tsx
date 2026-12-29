import type { Metadata } from "next";
import { PasswordSettings } from "@/admin/settings/passwords";
import { listLocks } from "@/server/admin";
import { requireOwner } from "@/server/auth";

export const metadata: Metadata = { title: "Passwords" };

export default async function PasswordsPage() {
  await requireOwner();
  return <PasswordSettings locks={await listLocks()} />;
}
