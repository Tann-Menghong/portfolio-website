"use client";

import clsx from "clsx";
import {
  FileText, House, Images, Inbox, Layers, LibraryBig, LogOut, Menu as MenuIcon, Palette, PenLine, Settings, SquareArrowOutUpRight, X, type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Dialog } from "radix-ui";
import { useState, type ReactNode } from "react";
import { signOut } from "@/server/actions/account";
import { useLibrary } from "./library";
import { IconButton } from "./ui/button";

type Item = { href: string; label: string; icon: LucideIcon; badge?: number; within?: { href: string; label: string }[] };

const linkClass =
  "flex min-h-10 items-center gap-3 rounded-control px-3 font-medium text-dim transition-colors hover:bg-sunken hover:text-ink aria-[current=page]:bg-brand-soft aria-[current=page]:text-brand-text";

function Nav({ unread, onNavigate }: { unread: number; onNavigate?: () => void }) {
  const pathname = usePathname();
  const { collections } = useLibrary();
  const isIn = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const items: Item[] = [
    { href: "/admin", label: "Overview", icon: House },
    { href: "/admin/pages", label: "Pages", icon: FileText },
    { href: "/admin/design", label: "Design", icon: Palette },
    { href: "/admin/projects", label: "Projects", icon: Layers },
    { href: "/admin/posts", label: "Posts", icon: PenLine },
    {
      href: "/admin/collections",
      label: "Collections",
      icon: LibraryBig,
      within: collections.map(({ id, name }) => ({ href: `/admin/collections/${id}`, label: name })),
    },
    { href: "/admin/media", label: "Media", icon: Images },
    { href: "/admin/messages", label: "Messages", icon: Inbox, badge: unread },
    { href: "/admin/settings", label: "Settings", icon: Settings },
  ];
  return (
    <nav aria-label="Admin">
      <ul className="grid gap-0.5">
        {items.map(({ href, label, icon: Icon, badge, within = [] }) => {
          const current = href === "/admin" ? pathname === href : isIn(href) && !within.some((item) => isIn(item.href));
          return (
            <li key={href}>
              <Link href={href} onClick={onNavigate} aria-current={current ? "page" : undefined} className={linkClass}>
                <Icon size={18} aria-hidden />
                <span className="flex-1">{label}</span>
                {badge ? (
                  <span className="min-w-5 rounded-full bg-brand px-1.5 text-center text-xs leading-5 font-semibold text-brand-ink">
                    {badge}
                    <span className="sr-only"> unread</span>
                  </span>
                ) : null}
              </Link>
              {within.length > 0 && (
                <ul className="mt-0.5 grid gap-0.5">
                  {within.map((item) => (
                    <li key={item.href}>
                      <Link href={item.href} onClick={onNavigate} aria-current={isIn(item.href) ? "page" : undefined} className={clsx(linkClass, "!min-h-9 ps-[2.625rem]")}>
                        <span className="truncate">{item.label}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function Sidebar({ name, email, unread, tile, onNavigate }: ShellProps & { onNavigate?: () => void }) {
  return (
    <div className="flex h-full flex-col gap-5 overflow-y-auto p-3">
      <Link href="/" prefetch={false} target="_blank" className="group flex items-center gap-3 rounded-control p-2 hover:bg-sunken">
        {tile}
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold">{name}</span>
          <span className="flex items-center gap-1 text-sm text-dim group-hover:text-ink">
            View site <SquareArrowOutUpRight size={13} aria-hidden />
          </span>
        </span>
      </Link>
      <Nav unread={unread} onNavigate={onNavigate} />
      <form action={signOut} className="mt-auto flex items-center justify-between gap-2 border-t px-2 pt-3">
        <span className="min-w-0 truncate text-sm text-dim" title={email}>
          {email}
        </span>
        <IconButton type="submit" icon={LogOut} label="Sign out" />
      </form>
    </div>
  );
}

type ShellProps = { name: string; email: string; unread: number; tile: ReactNode };

export function Shell({ children, ...props }: ShellProps & { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
      <a href="#main" className="sr-only z-50 rounded-control bg-brand px-4 py-2 text-brand-ink focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
        Skip to content
      </a>
      <aside className="sticky top-0 hidden h-dvh border-e bg-panel lg:block">
        <Sidebar {...props} />
      </aside>

      <Dialog.Root open={open} onOpenChange={setOpen}>
        <header className="sticky top-0 z-30 flex items-center justify-between border-b bg-panel px-3 py-2 lg:hidden">
          <Link href="/admin" className="flex min-w-0 items-center gap-2.5 font-semibold">
            {props.tile}
            <span className="truncate">{props.name}</span>
          </Link>
          <Dialog.Trigger asChild>
            <IconButton icon={MenuIcon} label="Open menu" tone="ink" size={20} />
          </Dialog.Trigger>
        </header>
        <Dialog.Portal>
          <Dialog.Overlay className="overlay-in fixed inset-0 z-40 bg-shade" />
          <Dialog.Content aria-describedby="" className="overlay-in fixed inset-y-0 end-0 z-40 w-72 max-w-[85vw] bg-panel shadow-pop outline-none">
            <Dialog.Title className="sr-only">Menu</Dialog.Title>
            <Dialog.Close asChild>
              <IconButton icon={X} label="Close menu" className="absolute end-2 top-3 z-10" />
            </Dialog.Close>
            <Sidebar {...props} onNavigate={() => setOpen(false)} />
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      <main id="main" tabIndex={-1} className={clsx("min-w-0 px-4 pt-6 pb-24 outline-none sm:px-8 lg:pt-9")}>
        <div className="mx-auto max-w-5xl">{children}</div>
      </main>
    </div>
  );
}
