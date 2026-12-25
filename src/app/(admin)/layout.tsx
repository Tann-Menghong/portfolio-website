import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Toaster } from "sonner";
import { ConfirmProvider } from "@/admin/ui/overlay";
import { getSite } from "@/server/content";
import { icons } from "@/server/metadata";
import "@/admin/admin.css";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSite();
  return {
    title: { default: "Admin", template: "%s – Admin" },
    icons: icons(site),
    robots: { index: false, follow: false },
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f4f5f8" },
    { media: "(prefers-color-scheme: dark)", color: "#0f1117" },
  ],
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <ConfirmProvider>{children}</ConfirmProvider>
        <Toaster
          position="bottom-center"
          theme="system"
          gap={8}
          toastOptions={{
            unstyled: true,
            classNames: {
              toast:
                "flex w-full items-center gap-3 rounded-panel bg-ink px-4 py-3 text-sm font-medium text-panel shadow-pop sm:w-[22rem]",
              error: "!bg-danger !text-panel",
              actionButton: "ms-auto shrink-0 rounded-control px-2 py-1 font-semibold underline underline-offset-4",
              icon: "shrink-0",
            },
          }}
        />
      </body>
    </html>
  );
}
