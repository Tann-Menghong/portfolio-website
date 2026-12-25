import { customCss, themeCss } from "@/lib/theme/css";
import { fontPreload, googleFontsHref } from "@/lib/theme/fonts";
import type { Theme } from "@/lib/theme/schema";

/** The theme as style elements: fonts, design tokens, then the owner's own CSS on top. */
export function ThemeStyles({ theme }: { theme: Theme }) {
  const fonts = [...new Set([fontPreload(theme.headingFont), fontPreload(theme.bodyFont)])].filter((href) => href !== null);
  const googleFonts = googleFontsHref([theme.headingFont, theme.bodyFont]);
  return (
    <>
      {fonts.map((href) => (
        <link key={href} rel="preload" as="font" type="font/woff2" href={href} crossOrigin="anonymous" />
      ))}
      {googleFonts && <link rel="stylesheet" href={googleFonts} />}
      <style dangerouslySetInnerHTML={{ __html: themeCss(theme) }} />
      {theme.customCss && <style dangerouslySetInnerHTML={{ __html: customCss(theme) }} />}
    </>
  );
}
