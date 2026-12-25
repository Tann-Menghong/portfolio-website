import type { ReactNode } from "react";
import { fillIn } from "@/lib/text";
import { NamePoster } from "../art/art";
import { composeName, columnsForName } from "../art/mosaic";
import type { RenderContext } from "../context";
import { ModeToggle } from "../islands/mode-toggle";
import { MobileMenu, NavLinks } from "../islands/nav";
import { Picture, SmartLink, Socials } from "../ui/parts";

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
    <SmartLink href="/" className="logo" data-part="header">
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

function Header({ ctx }: { ctx: RenderContext }) {
  const { header, labels, theme, identity } = ctx.site;
  const button = header.buttonLabel && header.buttonHref && (
    <SmartLink href={header.buttonHref} className="btn btn-small">
      {header.buttonLabel}
    </SmartLink>
  );
  return (
    <header className="site-header" data-tone="plain" data-part={ctx.preview ? "header" : undefined}>
      <div className="site-header-inner">
        <Logo ctx={ctx} />
        <nav className="site-nav">
          <NavLinks links={header.links} />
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
      data-part={ctx.preview ? "footer" : undefined}
    >
      {footer.layout === "poster" && <NamePoster name={identity.name} pairs={ctx.pairs} wide />}
      <div className="site-footer-inner">
        {footer.layout === "columns" && (
          <div className="footer-about">
            <strong>{identity.name}</strong>
            {(footer.text || identity.role) && <p>{footer.text || identity.role}</p>}
          </div>
        )}
        {footer.layout !== "columns" && footer.text && <p className="footer-text">{footer.text}</p>}
        {links.length > 0 && (
          <nav className="footer-links">
            <NavLinks links={links} />
          </nav>
        )}
        {footer.showSocials && <Socials identity={identity} />}
        {copyright && <p className="copyright">{copyright}</p>}
      </div>
    </footer>
  );
}

/** Header, page and footer. Used by the public layout and by the editor's preview. */
export function SiteFrame({ ctx, children }: { ctx: RenderContext; children: ReactNode }) {
  const { header, labels } = ctx.site;
  return (
    <div className="site" data-header={header.layout} data-sticky={header.sticky}>
      <a className="skip" href="#content">
        {labels.skip}
      </a>
      <Header ctx={ctx} />
      <main id="content" tabIndex={-1}>
        {children}
      </main>
      <Footer ctx={ctx} />
    </div>
  );
}
