"use client";

import { usePathname } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";

/** Counts a page view. Sends the path and where the visitor came from, nothing else. */
export function CountView() {
  const pathname = usePathname();
  useEffect(() => {
    const body = JSON.stringify({ path: pathname, from: document.referrer });
    if (!navigator.sendBeacon?.("/api/track", body)) {
      void fetch("/api/track", { method: "POST", body, keepalive: true }).catch(() => {});
    }
  }, [pathname]);
  return null;
}

const never = () => () => {};
const isOwner = () => document.cookie.split("; ").includes("portfolio_owner=1");

/** A shortcut from any public page to its editor, shown only in the owner's own browser. */
export function EditShortcut({ href }: { href: string }) {
  const owner = useSyncExternalStore(never, isOwner, () => false);
  return owner ? (
    <a className="edit-shortcut" href={href}>
      Edit this page
    </a>
  ) : null;
}
