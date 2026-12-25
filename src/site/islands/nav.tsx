"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, type ReactNode } from "react";
import { safeHref } from "@/lib/text";
import type { NavLink } from "@/lib/content/site";

function isCurrent(href: string, pathname: string): boolean {
  if (href.includes("#") || !href.startsWith("/")) return false;
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

export function NavLinks({ links, onNavigate }: { links: NavLink[]; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <ul>
      {links.map((link) => {
        const href = safeHref(link.href);
        if (!link.label || !href) return null;
        const shared = {
          href,
          onClick: onNavigate,
          "aria-current": isCurrent(href, pathname) ? ("page" as const) : undefined,
          ...(link.newTab ? { target: "_blank", rel: "noopener" } : {}),
        };
        return (
          <li key={link.id}>
            {href.startsWith("/") && !href.startsWith("/media/") ? <Link {...shared}>{link.label}</Link> : <a {...shared}>{link.label}</a>}
          </li>
        );
      })}
    </ul>
  );
}

/** The small-screen menu. A modal dialog, so focus stays inside and Escape closes it. */
export function MobileMenu({ links, open, close, children }: { links: NavLink[]; open: string; close: string; children?: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" className="menu-button" onClick={() => dialog.current?.showModal()}>
        {open}
      </button>
      <dialog ref={dialog} className="menu" aria-label={open}>
        <button type="button" className="menu-button" onClick={() => dialog.current?.close()}>
          {close}
        </button>
        <nav>
          <NavLinks links={links} onNavigate={() => dialog.current?.close()} />
        </nav>
        {children}
      </dialog>
    </>
  );
}
