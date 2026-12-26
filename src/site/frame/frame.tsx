import type { ReactNode } from "react";
import type { Tone } from "@/lib/content/values";
import { fillIn } from "@/lib/text";
import { NameBand } from "../art/art";
import { composeName, columnsForName } from "../art/mosaic";
import { editable, words, type RenderContext } from "../context";
import { edgeProps } from "../edges";
import { ModeToggle } from "../islands/mode-toggle";
import { MobileMenu, NavLinks } from "../islands/nav";
import { Picture, SmartLink, Socials } from "../ui/parts";
import { Notice } from "./notice";

/** The first letter of the owner's poster, small enough to sit beside a name. */
export function LogoTile({ ctx }: { ctx: RenderContext }) {
  const name = ctx.site.identity.name || "Portfolio";
  const [tile] = composeName(name, { cols: columnsForName(name), pairs: ctx.pairs }).tiles;
  return (
    <span className={`tile logo-tile g-${tile.ground} f-${tile.figure}`} aria-hidden="true">
      {tile.path ? (
        <svg viewBox="0 0 100 100">
          <path fillRule="evenodd" d={tile.path} />
        </svg>
      ) : (
        <span className="tile-text">{tile.text}</span>
      )}
    </span>
  );
}

function Logo({ ctx }: { ctx: RenderContext }) {
  const { header, identity } = ctx.site;
  const image = header.logo === "image" ? header.logoImage : null;
  return (
    <SmartLink href="/" className="logo" {...editable(ctx, "logo")}>
      {image ? (
        <span className="logo-image" style={{ height: header.logoHeight }}>
          <Picture image={{ ...image, alt: image.alt || identity.name }} eager sizes="240px" />
        </span>
      ) : (
        <>
          {header.logo === "tile" && <LogoTile ctx={ctx} />}
          <span>{identity.name}</span>
        </>
      )}
    </SmartLink>
  );
}

function Header({ ctx, tone }: { ctx: RenderContext; tone: Tone }) {
  const { header, labels, theme, identity } = ctx.site;
  const button = header.buttonLabel && header.buttonHref && (
    <SmartLink href={header.buttonHref} className="btn btn-small" {...editable(ctx, "buttonLabel")}>
      <span {...words(ctx, "buttonLabel")}>{header.buttonLabel}</span>
    </SmartLink>
  );
  return (
    <header className="site-header" data-tone={tone} data-part={ctx.preview ? "header" : undefined}>
      <div className="site-header-inner">
        <Logo ctx={ctx} />
        <nav className="site-nav" {...editable(ctx, "links")}>
          <NavLinks links={header.links} preview={ctx.preview} />
        </nav>
        <div className="site-header-end">
          {theme.modeToggle && <ModeToggle label={labels.themeToggle} />}
          {button}
          {header.links.length > 0 && (
            <MobileMenu links={header.links} open={labels.menu} close={labels.close}>
              {button}
              <Socials identity={identity} />
            </MobileMenu>
          )}
        </div>
      </div>
    </header>
  );
}

function Footer({ ctx }: { ctx: RenderContext }) {
  const { footer, identity, header } = ctx.site;
  const links = footer.links.length ? footer.links : footer.layout === "columns" ? header.links : [];
  const copyright = fillIn(footer.copyright, { year: new Date().getFullYear(), name: identity.name });
  return (
    <footer
      className="site-footer"
      data-tone={footer.tone}
      data-layout={footer.layout}
      {...edgeProps(footer.edge)}
      data-part={ctx.preview ? "footer" : undefined}
    >
      {footer.layout === "poster" && <NameBand name={identity.name} pairs={ctx.pairs} />}
      <div className="site-footer-inner">
        {footer.layout === "columns" && (
          <div className="footer-about">
            <strong>{identity.name}</strong>
            {(footer.text || identity.role) && <p {...(footer.text ? words : editable)(ctx, "text")}>{footer.text || identity.role}</p>}
          </div>
        )}
        {footer.layout !== "columns" && footer.text && (
          <p className="footer-text" {...words(ctx, "text")}>
            {footer.text}
          </p>
        )}
        {links.length > 0 && (
          <nav className="footer-links" {...editable(ctx, "links")}>
            <NavLinks links={links} preview={ctx.preview} />
          </nav>
        )}
        {footer.showSocials && <Socials identity={identity} />}
        {copyright && (
          <p className="copyright" {...words(ctx, "copyright")}>
            {copyright}
          </p>
        )}
      </div>
    </footer>
  );
}

/** Header, page and footer. Used by the public layout and by the editor's preview. */
export function SiteFrame({ ctx, children }: { ctx: RenderContext; children: ReactNode }) {
  const { header, labels } = ctx.site;
  const overlay = header.overlay && header.layout !== "sidebar";
  return (
    <div className="site" data-header={header.layout} data-sticky={header.sticky} data-overlay={overlay}>
      <a className="skip" href="#content">
        {labels.skip}
      </a>
      <Notice ctx={ctx} />
      {/* Laid over a section, the header takes that section's colors, unless it floats in a box of its own. */}
      <Header ctx={ctx} tone={overlay && header.layout !== "pill" ? "plain" : header.tone} />
      <main id="content" tabIndex={-1}>
        {children}
      </main>
      <Footer ctx={ctx} />
    </div>
  );
}
