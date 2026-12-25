import type { Metadata } from "next";
import type { ReactNode } from "react";
import { textDirection } from "@/lib/text";
import { themeAttributes } from "@/lib/theme/css";
import { requireOwner } from "@/server/auth";
import { getSite } from "@/server/content";
import { icons } from "@/server/metadata";
import "@/site/site.css";

/** Pages wearing the site's styles that only the owner can open: the editor's canvas and drafts. */

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return { title: "Preview", icons: icons(await getSite()), robots: { index: false, follow: false } };
}

export default async function PreviewLayout({ children }: { children: ReactNode }) {
  await requireOwner();
  const { theme, seo } = await getSite();
  const language = seo.language || "en";
  return (
    <html lang={language} dir={textDirection(language)} {...themeAttributes(theme)} suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
