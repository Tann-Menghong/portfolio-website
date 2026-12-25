import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SetupForm } from "@/admin/auth/setup-form";
import { hasOwner, setupCode } from "@/server/auth";

export const metadata: Metadata = { title: "Set up" };

export default async function SetupPage() {
  if (await hasOwner()) redirect("/admin/login");
  return <SetupForm needsCode={(await setupCode()) !== null} />;
}
