"use client";

import { useSyncExternalStore } from "react";

const never = () => () => {};

function relative(date: Date): string {
  const seconds = (Date.now() - date.getTime()) / 1000;
  if (seconds < 0) return full(date);
  if (seconds < 60) return "just now";
  const steps = [
    [60, "minute"],
    [3600, "hour"],
    [86_400, "day"],
  ] as const;
  const [size, unit] = steps.findLast(([size]) => seconds >= size)!;
  const count = Math.floor(seconds / size);
  if (unit === "day" && count > 6) return full(date);
  return new Intl.RelativeTimeFormat("en", { numeric: "auto" }).format(-count, unit);
}

function full(date: Date): string {
  const sameYear = date.getFullYear() === new Date().getFullYear();
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric", ...(sameYear ? {} : { year: "numeric" }) }).format(date);
}

const exactly = (date: Date) => new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(date);

/** A date in the reader's own time zone: “2 hours ago”, then “Mar 4” once it's older. */
export function When({ at, exact = false }: { at: number | string; exact?: boolean }) {
  const date = new Date(at);
  // The server doesn't know the reader's time zone, so it leaves the calendar date.
  const text = useSyncExternalStore(never, () => (exact ? exactly(date) : relative(date)), () => date.toISOString().slice(0, 10));
  return (
    <time dateTime={date.toISOString()} title={date.toISOString().replace("T", " ").slice(0, 16) + " UTC"}>
      {text}
    </time>
  );
}
