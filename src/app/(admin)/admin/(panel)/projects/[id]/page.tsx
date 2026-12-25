import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProjectForm } from "@/admin/projects/project-form";
import { getProjectForm } from "@/server/admin";
import { siteHost } from "@/lib/text";
import { requireOwner } from "@/server/auth";
import { getSite } from "@/server/content";

export const metadata: Metadata = { title: "Edit project" };

export default async function ProjectPage({ params }: PageProps<"/admin/projects/[id]">) {
  await requireOwner();
  const { id } = await params;
  const [form, site] = await Promise.all([getProjectForm(id), getSite()]);
  if (!form) notFound();
  return <ProjectForm key={id} id={id} {...form} siteName={site.identity.name} site={siteHost(site.seo.siteUrl)} />;
}
