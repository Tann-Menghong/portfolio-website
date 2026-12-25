"use client";

import clsx from "clsx";
import { X, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { AlertDialog, Dialog as RadixDialog, DropdownMenu, Popover as RadixPopover } from "radix-ui";
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import { Button, IconButton } from "./button";

export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  wide = false,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
}) {
  return (
    <RadixDialog.Root open={open} onOpenChange={onOpenChange}>
      <RadixDialog.Portal>
        <RadixDialog.Overlay className="overlay-in fixed inset-0 z-50 bg-shade" />
        <RadixDialog.Content
          aria-describedby={description ? undefined : ""}
          className={clsx(
            "pop-in fixed inset-x-3 top-[6vh] z-50 mx-auto flex max-h-[88vh] flex-col rounded-panel bg-panel shadow-pop outline-none",
            wide ? "max-w-5xl" : "max-w-lg",
          )}
        >
          <div className="flex items-start justify-between gap-4 px-5 pt-4 pb-3">
            <div>
              <RadixDialog.Title className="text-lg font-semibold">{title}</RadixDialog.Title>
              {description && <RadixDialog.Description className="mt-0.5 text-sm text-dim">{description}</RadixDialog.Description>}
            </div>
            <RadixDialog.Close asChild>
              <IconButton icon={X} label="Close" className="-me-2 -mt-1.5" />
            </RadixDialog.Close>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-5">{children}</div>
          {footer && <div className="flex flex-wrap justify-end gap-2 border-t px-5 py-3">{footer}</div>}
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}

export function Popover({
  trigger,
  children,
  open,
  onOpenChange,
  align = "start",
  className,
}: {
  trigger: ReactNode;
  children: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  align?: "start" | "center" | "end";
  className?: string;
}) {
  return (
    <RadixPopover.Root open={open} onOpenChange={onOpenChange}>
      <RadixPopover.Trigger asChild>{trigger}</RadixPopover.Trigger>
      <RadixPopover.Portal>
        <RadixPopover.Content
          align={align}
          sideOffset={6}
          collisionPadding={12}
          className={clsx("pop-in z-50 max-h-(--radix-popover-content-available-height) overflow-y-auto rounded-panel bg-panel p-3 shadow-pop outline-none", className)}
        >
          {children}
        </RadixPopover.Content>
      </RadixPopover.Portal>
    </RadixPopover.Root>
  );
}

export type MenuItem =
  | ({ label: string; icon?: LucideIcon; danger?: boolean; disabled?: boolean; hint?: string } & (
      | { onSelect: () => void; href?: undefined }
      | { href: string; newTab?: boolean; current?: boolean; onSelect?: undefined }
    ))
  | "divider";

export function Menu({ trigger, items, align = "end" }: { trigger: ReactNode; items: (MenuItem | false | null)[]; align?: "start" | "end" }) {
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger asChild>{trigger}</DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align={align}
          sideOffset={4}
          collisionPadding={12}
          className="pop-in z-50 max-h-(--radix-dropdown-menu-content-available-height) max-w-80 min-w-48 overflow-y-auto rounded-panel bg-panel p-1.5 shadow-pop outline-none"
        >
          {items.map((item, i) => {
            if (!item) return null;
            if (item === "divider") return <DropdownMenu.Separator key={i} className="my-1.5 border-t" />;
            const Icon = item.icon;
            const content = (
              <>
                {Icon && <Icon size={16} aria-hidden className={item.danger ? undefined : "text-dim"} />}
                <span className="flex-1 truncate">{item.label}</span>
                {item.hint && <span className="text-xs text-dim">{item.hint}</span>}
              </>
            );
            return (
              <DropdownMenu.Item
                key={i}
                asChild={item.href !== undefined}
                onSelect={item.onSelect}
                disabled={item.disabled}
                className={clsx(
                  "flex min-h-9 cursor-pointer items-center gap-2.5 rounded-control px-2.5 text-sm outline-none data-disabled:cursor-default data-disabled:opacity-45",
                  item.danger ? "text-danger data-highlighted:bg-danger-soft" : "aria-[current=page]:text-brand-text data-highlighted:bg-sunken",
                )}
              >
                {item.href === undefined ? (
                  content
                ) : (
                  <Link href={item.href} prefetch={item.newTab ? false : undefined} target={item.newTab ? "_blank" : undefined} aria-current={item.current ? "page" : undefined}>
                    {content}
                  </Link>
                )}
              </DropdownMenu.Item>
            );
          })}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

// ── Asking before something can't be undone ─────────────────────────────────

type Question = { title: string; body?: string; action: string; danger?: boolean };

const ConfirmContext = createContext<(question: Question) => Promise<boolean>>(async () => false);

/** `if (await confirm({ title, action })) …` */
export const useConfirm = () => useContext(ConfirmContext);

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [question, setQuestion] = useState<Question | null>(null);
  const [open, setOpen] = useState(false);
  const answer = useRef<(yes: boolean) => void>(() => {});

  const confirm = useCallback((next: Question) => {
    setQuestion(next);
    setOpen(true);
    return new Promise<boolean>((resolve) => {
      answer.current = resolve;
    });
  }, []);

  const settle = (yes: boolean) => {
    setOpen(false);
    answer.current(yes);
  };

  return (
    <ConfirmContext value={confirm}>
      {children}
      <AlertDialog.Root open={open} onOpenChange={(next) => !next && settle(false)}>
        <AlertDialog.Portal>
          <AlertDialog.Overlay className="overlay-in fixed inset-0 z-[60] bg-shade" />
          <AlertDialog.Content className="pop-in fixed inset-x-4 top-[22vh] z-[60] mx-auto max-w-md rounded-panel bg-panel p-5 shadow-pop outline-none">
            <AlertDialog.Title className="text-lg font-semibold">{question?.title}</AlertDialog.Title>
            <AlertDialog.Description className="mt-1.5 text-dim">{question?.body}</AlertDialog.Description>
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <AlertDialog.Cancel asChild>
                <Button>Cancel</Button>
              </AlertDialog.Cancel>
              <AlertDialog.Action asChild>
                <Button variant={question?.danger ? "danger" : "primary"} onClick={() => settle(true)}>
                  {question?.action}
                </Button>
              </AlertDialog.Action>
            </div>
          </AlertDialog.Content>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </ConfirmContext>
  );
}
