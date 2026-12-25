import clsx from "clsx";
import { LoaderCircle, type LucideIcon } from "lucide-react";
import type { ComponentPropsWithRef } from "react";

type Look = {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md";
};

export function buttonClass({ variant = "secondary", size = "md" }: Look = {}, className?: string): string {
  return clsx(
    "inline-flex shrink-0 items-center justify-center gap-2 rounded-control font-medium whitespace-nowrap select-none transition-colors disabled:opacity-50",
    size === "sm" ? "min-h-8 px-3 text-sm" : "min-h-10 px-4 text-base",
    {
      primary: "bg-brand text-brand-ink hover:bg-[color-mix(in_oklab,var(--brand)_86%,var(--ink))]",
      secondary: "border border-line-strong bg-panel text-ink hover:bg-sunken",
      ghost: "text-ink hover:bg-sunken",
      danger: "border border-line-strong bg-panel text-danger hover:border-danger hover:bg-danger-soft",
    }[variant],
    className,
  );
}

export function Button({
  variant,
  size,
  icon: Icon,
  busy = false,
  className,
  children,
  disabled,
  type = "button",
  ...rest
}: Look & { icon?: LucideIcon; busy?: boolean } & ComponentPropsWithRef<"button">) {
  return (
    <button type={type} className={buttonClass({ variant, size }, className)} disabled={disabled || busy} aria-busy={busy || undefined} {...rest}>
      {busy ? <LoaderCircle size={16} className="animate-spin" aria-hidden /> : Icon && <Icon size={16} aria-hidden />}
      {children}
    </button>
  );
}

/** A square button showing only an icon. The label is read aloud and shown on hover. */
export function IconButton({
  icon: Icon,
  label,
  className,
  size = 17,
  tone = "dim",
  type = "button",
  ...rest
}: { icon: LucideIcon; label: string; size?: number; tone?: "dim" | "ink" | "danger" } & Omit<ComponentPropsWithRef<"button">, "children">) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={clsx(
        "grid size-9 shrink-0 place-items-center rounded-control transition-colors hover:bg-sunken disabled:opacity-35 disabled:hover:bg-transparent aria-pressed:bg-brand-soft aria-pressed:text-brand-text",
        { dim: "text-dim hover:text-ink", ink: "text-ink", danger: "text-dim hover:bg-danger-soft hover:text-danger" }[tone],
        className,
      )}
      {...rest}
    >
      <Icon size={size} aria-hidden />
    </button>
  );
}
