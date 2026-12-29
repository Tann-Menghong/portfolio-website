import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SetupForm } from "@/admin/collections/setup-form";
import { getCollectionSetup } from "@/server/admin";
import { requireOwner } from "@/server/auth";

export const metadata: Metadata = { title: "Fields and settings" };

export default async function CollectionSetupPage({ params }: PageProps<"/admin/collections/[id]/setup">) {
  await requireOwner();
  const { id } = await params;
  const setup = await getCollectionSetup(id);
  if (!setup) notFound();
  return <SetupForm key={id} id={id} {...setup} />;
}
