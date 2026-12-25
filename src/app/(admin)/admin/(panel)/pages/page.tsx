import type { Metadata } from "next";
import { PageList } from "@/admin/pages/page-list";
import { listPages } from "@/server/admin";
import { requireOwner } from "@/server/auth";

export const metadata: Metadata = { title: "Pages" };

export default async function PagesPage({ searchParams }: PageProps<"/admin/pages">) {
  await requireOwner();
  const [pages, query] = await Promise.all([listPages(), searchParams]);
  return <PageList pages={pages.map((page) => ({ ...page, updatedAt: page.updatedAt.getTime() }))} startNew={"new" in query} />;
}
