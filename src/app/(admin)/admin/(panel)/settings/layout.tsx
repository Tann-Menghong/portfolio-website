import type { ReactNode } from "react";
import { SettingsNav } from "@/admin/settings/nav";
import { PageHeader } from "@/admin/ui/layout";

export default function SettingsLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <PageHeader title="Settings" />
      <SettingsNav />
      <div className="max-w-3xl">{children}</div>
    </>
  );
}
