import clsx from "clsx";
import type { ReactNode } from "react";

export function PageHeader({ title, children, note }: { title: string; note?: ReactNode; children?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {note && <p className="mt-1 max-w-prose text-dim">{note}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </header>
  );
}

export function Panel({ title, action, children, className, flush }: { title?: string; action?: ReactNode; children: ReactNode; className?: string; flush?: boolean }) {
  return (
    <section className={clsx("rounded-panel border bg-panel", className)}>
      {title && (
        <div className="flex min-h-12 items-center justify-between gap-4 px-5 pt-3">
          <h2 className="font-semibold">{title}</h2>
          {action}
        </div>
      )}
      <div className={flush ? undefined : clsx("p-5", title && "pt-3")}>{children}</div>
    </section>
  );
}

export function Badge({ tone = "neutral", children }: { tone?: "neutral" | "good" | "brand" | "danger"; children: ReactNode }) {
  return (
    <span
      className={clsx(
        "inline-flex min-h-6 items-center rounded-[5px] px-2 text-xs font-medium whitespace-nowrap",
        {
          neutral: "bg-sunken text-dim",
          good: "bg-good-soft text-good",
          brand: "bg-brand-soft text-brand-text",
          danger: "bg-danger-soft text-danger",
        }[tone],
      )}
    >
      {children}
    </span>
  );
}

export function Empty({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="grid justify-items-center gap-1.5 px-6 py-14 text-center">
      <p className="font-semibold">{title}</p>
      {children && <p className="max-w-sm text-dim">{children}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}
