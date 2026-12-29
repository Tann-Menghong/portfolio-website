"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

const TABS = [
  ["profile", "Profile"],
  ["sharing", "Search and sharing"],
  ["wording", "Wording"],
  ["contact", "Contact form"],
  ["passwords", "Passwords"],
  ["code", "Code and privacy"],
  ["account", "Account"],
  ["backup", "Backup"],
];

export function SettingsNav() {
  const pathname = usePathname();
  const list = useRef<HTMLUListElement>(null);

  // On a phone the tabs scroll sideways, so the current one is brought into view.
  useEffect(() => {
    const current = list.current?.querySelector<HTMLElement>("[aria-current]");
    if (current && list.current) list.current.scrollLeft = current.offsetLeft - 24;
  }, [pathname]);

  return (
    <nav aria-label="Settings" className="-mx-4 mb-6 border-b sm:-mx-8 lg:mx-0">
      <ul ref={list} className="relative flex gap-5 overflow-x-auto px-4 [scrollbar-width:none] sm:px-8 lg:px-0">
        {TABS.map(([path, label]) => (
          <li key={path}>
            <Link
              href={`/admin/settings/${path}`}
              aria-current={pathname === `/admin/settings/${path}` ? "page" : undefined}
              className="flex min-h-11 items-center border-b-2 border-transparent font-medium whitespace-nowrap text-dim hover:text-ink aria-[current=page]:border-brand aria-[current=page]:text-ink"
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
