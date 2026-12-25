import type { Metadata } from "next";
import { AccountSettings } from "@/admin/settings/account";
import { countOtherSessions, requireOwner } from "@/server/auth";

export const metadata: Metadata = { title: "Account" };

export default async function AccountPage() {
  const owner = await requireOwner();
  return <AccountSettings email={owner.email} others={await countOtherSessions(owner)} />;
}
