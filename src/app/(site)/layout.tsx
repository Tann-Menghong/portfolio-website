import type { Metadata, Viewport } from "next";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { hasOwner } from "@/server/auth";
import { getContext } from "@/server/context";
import { getSite } from "@/server/content";
import { headElements } from "@/server/head";
import { icons, siteUrl } from "@/server/metadata";
import { customCss, themeAttributes, themeCss } from "@/lib/theme/css";
import { fontPreload, googleFontsHref } from "@/lib/theme/fonts";
import { SiteFrame } from "@/site/frame/frame";
import { MODE_SCRIPT } from "@/site/mode";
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

const RIGHT_TO_LEFT = /^(ar|ckb|dv|fa|he|ps|sd|ur|yi)\b/i;

export default async function SiteLayout({ children }: { children: ReactNode }) {
  if (!(await hasOwner())) redirect("/admin/setup");

  const ctx = await getContext();
  const { theme, seo, advanced } = ctx.site;
  const language = seo.language || "en";
  const fonts = [...new Set([fontPreload(theme.headingFont), fontPreload(theme.bodyFont)])].filter((href) => href !== null);
  const googleFonts = googleFontsHref([theme.headingFont, theme.bodyFont]);

  return (
    <html lang={language} dir={RIGHT_TO_LEFT.test(language) ? "rtl" : undefined} {...themeAttributes(theme)} suppressHydrationWarning>
      <head>
        {fonts.map((href) => (
          <link key={href} rel="preload" as="font" type="font/woff2" href={href} crossOrigin="anonymous" />
        ))}
        {googleFonts && <link rel="stylesheet" href={googleFonts} />}
        <style dangerouslySetInnerHTML={{ __html: themeCss(theme) }} />
        {theme.customCss && <style dangerouslySetInnerHTML={{ __html: customCss(theme) }} />}
        {theme.modeToggle && <script dangerouslySetInnerHTML={{ __html: MODE_SCRIPT }} />}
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
