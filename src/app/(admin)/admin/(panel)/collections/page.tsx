import type { Metadata } from "next";
import { CollectionList } from "@/admin/collections/collection-list";
import { listCollections } from "@/server/admin";
import { requireOwner } from "@/server/auth";

export const metadata: Metadata = { title: "Collections" };

export default async function CollectionsPage({ searchParams }: PageProps<"/admin/collections">) {
  await requireOwner();
  const [collections, query] = await Promise.all([listCollections(), searchParams]);
  return <CollectionList collections={collections} startNew={"new" in query} />;
}
