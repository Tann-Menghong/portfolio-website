import clsx from "clsx";
import Link from "next/link";
import type { ReactNode } from "react";

/** The frame around a list of rows. */
export const rowsClass = "divide-y rounded-panel border bg-panel";
/** For the `<li>` around a row, so corners stay round while hovering and dragging. */
export const rowItemClass = "bg-panel first:rounded-t-panel last:rounded-b-panel";

/** One thing in a list. The whole row opens it; buttons inside keep working. */
export function Row({
  href,
  title,
  note,
  handle,
  picture,
  badges,
  children,
}: {
  href: string;
  title: string;
  note?: ReactNode;
  handle?: ReactNode;
  picture?: ReactNode;
  /** Beside the buttons, or in front of the note where there's no room for that. */
  badges?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className={clsx("relative flex min-h-16 items-center gap-3 rounded-[inherit] py-2.5 pe-2 hover:bg-sunken/60", handle ? "ps-1.5" : "ps-4")}>
      {handle && <span className="relative z-1">{handle}</span>}
      {picture && <span className="relative h-11 w-16 shrink-0 overflow-hidden rounded-[5px] bg-sunken [&>*]:absolute [&>*]:inset-0 [&>*]:size-full [&>*]:object-cover">{picture}</span>}
      <span className="min-w-0 flex-1">
        <Link href={href} className="block truncate font-medium after:absolute after:inset-0 after:rounded-[inherit] after:content-['']">
          {title}
        </Link>
        <span className="mt-0.5 flex items-center gap-1.5 text-sm text-dim sm:mt-0">
          {badges && <span className="flex shrink-0 gap-1.5 sm:hidden">{badges}</span>}
          <span className="truncate first-letter:uppercase">{note}</span>
        </span>
      </span>
      {badges && <span className="flex shrink-0 gap-1.5 max-sm:hidden">{badges}</span>}
      <span className="relative z-1 flex shrink-0 items-center gap-1.5">{children}</span>
    </div>
  );
}
