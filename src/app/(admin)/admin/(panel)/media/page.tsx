import type { Metadata } from "next";
import { MediaLibrary } from "@/admin/media/library";
import { PageHeader } from "@/admin/ui/layout";
import { requireOwner } from "@/server/auth";

export const metadata: Metadata = { title: "Media" };

export default async function MediaPage() {
  await requireOwner();
  return (
    <>
      <PageHeader title="Media" note="Images are resized for every screen when you upload them." />
      <MediaLibrary />
    </>
  );
}
