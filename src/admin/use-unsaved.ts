"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { useConfirm } from "./ui/overlay";

/** The part of the browser's Navigation API used here. Not every browser has it yet. */
type TraverseEvent = Event & { navigationType: string; destination: { key: string } };
type NavigationApi = EventTarget & { traverseTo(key: string): unknown };

export const LEAVE_QUESTION = {
  title: "Leave without saving?",
  body: "Your latest changes haven’t been saved and will be lost.",
  action: "Leave",
  danger: true,
};

/** While there are unsaved changes, every way out of the page asks first. */
export function useUnsaved(dirty: boolean): void {
  const router = useRouter();
  const confirm = useConfirm();
  const waiting = useRef(false);

  useEffect(() => {
    if (!dirty) return;
    let leaving = false;

    async function ask(leave: () => void) {
      if (waiting.current) return;
      waiting.current = true;
      if (await confirm(LEAVE_QUESTION)) {
        leaving = true;
        leave();
      }
      waiting.current = false;
    }

    // Closing the tab or loading another site: the browser shows its own question.
    const onUnload = (event: BeforeUnloadEvent) => {
      if (!leaving) event.preventDefault();
    };

    // Links inside the admin change the page without unloading it.
    const onClick = (event: MouseEvent) => {
      const link = event.target instanceof Element ? event.target.closest("a") : null;
      if (!link || leaving || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey) return;
      if (link.target === "_blank" || link.origin !== location.origin || link.hasAttribute("download")) return;
      if (link.pathname === location.pathname && link.hash) return;
      event.preventDefault();
      event.stopPropagation();
      void ask(() => (link.pathname.startsWith("/admin") ? router.push(link.pathname + link.search) : location.assign(link.href)));
    };

    // Back and forward buttons.
    const navigation = (window as { navigation?: NavigationApi }).navigation;
    const onNavigate = (event: Event) => {
      const { navigationType, cancelable, destination } = event as TraverseEvent;
      if (navigationType !== "traverse" || !cancelable || leaving) return;
      event.preventDefault();
      void ask(() => navigation?.traverseTo(destination.key));
    };

    window.addEventListener("beforeunload", onUnload);
    document.addEventListener("click", onClick, true);
    navigation?.addEventListener("navigate", onNavigate);
    return () => {
      window.removeEventListener("beforeunload", onUnload);
      document.removeEventListener("click", onClick, true);
      navigation?.removeEventListener("navigate", onNavigate);
    };
  }, [dirty, router, confirm]);
}
