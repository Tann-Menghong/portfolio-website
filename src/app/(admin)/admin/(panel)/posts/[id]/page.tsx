import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PostForm } from "@/admin/posts/post-form";
import { getPostForm } from "@/server/admin";
import { siteHost } from "@/lib/text";
import { requireOwner } from "@/server/auth";
import { getSite } from "@/server/content";

export const metadata: Metadata = { title: "Edit post" };

export default async function PostPage({ params }: PageProps<"/admin/posts/[id]">) {
  await requireOwner();
  const { id } = await params;
  const [form, site] = await Promise.all([getPostForm(id), getSite()]);
  if (!form) notFound();
  return <PostForm key={id} id={id} {...form} siteName={site.identity.name} site={siteHost(site.seo.siteUrl)} />;
}
