import type { Metadata } from "next";
import { ProfileSettings } from "@/admin/settings/profile";
import { requireOwner } from "@/server/auth";
import { getSite } from "@/server/content";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage() {
  await requireOwner();
  const { identity } = await getSite();
  return <ProfileSettings identity={identity} />;
}
