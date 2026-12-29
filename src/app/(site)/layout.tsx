import type { Metadata, Viewport } from "next";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { hasOwner } from "@/server/auth";
import { getContext } from "@/server/context";
import { getSite } from "@/server/content";
import { headElements } from "@/server/head";
import { getLocks } from "@/server/locks";
import { icons, siteUrl } from "@/server/metadata";
import { themeAttributes } from "@/lib/theme/css";
import { SiteFrame } from "@/site/frame/frame";
import { ThemeStyles } from "@/site/frame/styles";
import { textDirection } from "@/lib/text";
import { hasNotice } from "@/site/frame/notice";
import { rememberScript } from "@/site/remember";
import { CountView } from "@/site/islands/visit";
import "@/site/site.css";

// Pages are built on first visit, then reused until something is saved in the admin.
// The timer only matters for posts scheduled to appear at a later date.
export const revalidate = 600;

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSite();
  return { metadataBase: new URL(siteUrl(site)), icons: icons(site), title: site.identity.name };
}

export async function generateViewport(): Promise<Viewport> {
  const { theme } = await getSite();
  return {
    themeColor:
      theme.mode === "auto"
        ? [
            { media: "(prefers-color-scheme: light)", color: theme.light.bg },
            { media: "(prefers-color-scheme: dark)", color: theme.dark.bg },
          ]
        : theme[theme.mode].bg,
  };
}

export default async function SiteLayout({ children }: { children: ReactNode }) {
  if (!(await hasOwner())) redirect("/admin/setup");

  const [ctx, locks] = await Promise.all([getContext(), getLocks()]);
  const { theme, seo, advanced, header } = ctx.site;
  const language = seo.language || "en";
  const remembered = rememberScript({ mode: theme.modeToggle, notice: header.noticeClose && hasNotice(ctx.site), locks: locks.length > 0 });

  return (
    <html lang={language} dir={textDirection(language)} {...themeAttributes(theme)} suppressHydrationWarning>
      <head>
        <ThemeStyles theme={theme} />
        {remembered && <script dangerouslySetInnerHTML={{ __html: remembered }} />}
        {headElements(advanced.headHtml)}
      </head>
      <body>
        <SiteFrame ctx={ctx}>{children}</SiteFrame>
        {advanced.trackViews && <CountView />}
        {advanced.bodyHtml && <div dangerouslySetInnerHTML={{ __html: advanced.bodyHtml }} suppressHydrationWarning />}
      </body>
    </html>
  );
}
