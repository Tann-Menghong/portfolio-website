"use client";

import clsx from "clsx";
import { useState, type KeyboardEvent } from "react";

type Day = { day: string; count: number };

const format = (day: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en", { timeZone: "UTC", ...options }).format(new Date(`${day}T00:00:00Z`));
const short = (day: string) => format(day, { month: "short", day: "numeric" });
const long = (day: string) => format(day, { weekday: "long", month: "short", day: "numeric" });
const number = new Intl.NumberFormat("en");
const plural = (count: number) => `${number.format(count)} ${count === 1 ? "view" : "views"}`;

/** A round number at or above the busiest day, that halves cleanly. */
function niceMax(max: number): number {
  if (max <= 4) return 4;
  const power = 10 ** Math.floor(Math.log10(max));
  return [1, 2, 4, 5, 6, 8, 10].map((step) => step * power).find((value) => value >= max && value % 2 === 0) ?? max;
}

/** Views per day. Hover, tap or use the arrow keys to read a single day. */
export function ViewsChart({ days }: { days: Day[] }) {
  const [active, setActive] = useState<number | null>(null);
  const top = niceMax(Math.max(...days.map((d) => d.count)));
  const total = days.reduce((sum, d) => sum + d.count, 0);
  const last = days.length - 1;
  const shown = active === null ? null : days[active];

  function onKeyDown(event: KeyboardEvent) {
    const step = { ArrowLeft: -1, ArrowRight: 1, Home: -Infinity, End: Infinity }[event.key];
    if (step === undefined) return;
    event.preventDefault();
    setActive((index) => Math.min(last, Math.max(0, (index ?? last) + step)));
  }

  return (
    <figure>
      <div className="grid grid-cols-[2.25rem_minmax(0,1fr)]">
        <div className="relative h-44 text-xs text-dim tabular-nums" aria-hidden="true">
          {[top, top / 2, 0].map((tick) => (
            <span key={tick} className="absolute end-2 -translate-y-1/2" style={{ top: `${100 - (tick / top) * 100}%` }}>
              {number.format(tick)}
            </span>
          ))}
        </div>
        <div
          className="relative h-44 rounded-[3px]"
          role="img"
          aria-label={`Views per day, ${short(days[0].day)} to ${short(days[last].day)}: ${plural(total)} in total.${shown ? ` ${long(shown.day)}: ${plural(shown.count)}.` : ""}`}
          tabIndex={0}
          onKeyDown={onKeyDown}
          onFocus={() => setActive((index) => index ?? last)}
          onBlur={() => setActive(null)}
          onPointerLeave={() => setActive(null)}
        >
          {[0, 50, 100].map((at) => (
            <span key={at} className="absolute inset-x-0 border-t" style={{ top: `${at}%` }} />
          ))}
          <div className="absolute inset-0 flex">
            {days.map((day, i) => (
              // The whole column reacts, not only the painted bar.
              <div key={day.day} className="flex h-full flex-1 items-end justify-center px-px" onPointerEnter={() => setActive(i)} onPointerDown={() => setActive(i)}>
                <div
                  className={clsx(
                    "w-full max-w-6 rounded-t-[4px] bg-chart transition-opacity",
                    active !== null && active !== i && "opacity-45",
                  )}
                  style={{ height: `${(day.count / top) * 100}%`, minHeight: day.count ? 3 : 0 }}
                />
              </div>
            ))}
          </div>
          {shown && active !== null && (
            <div
              className="pointer-events-none absolute z-10 -translate-y-full rounded-control bg-ink px-2.5 py-1.5 text-panel whitespace-nowrap"
              style={{
                top: `calc(${100 - (shown.count / top) * 100}% - 8px)`,
                left: `${((active + 0.5) / days.length) * 100}%`,
                translate: `${active < 4 ? "-12%" : active > last - 4 ? "-88%" : "-50%"} 0`,
              }}
            >
              <span className="block text-sm font-semibold">{plural(shown.count)}</span>
              <span className="block text-xs opacity-80">{long(shown.day)}</span>
            </div>
          )}
        </div>
        <span />
        <div className="mt-2 flex justify-between text-xs text-dim" aria-hidden="true">
          <span>{short(days[0].day)}</span>
          <span>{short(days[Math.floor(last / 2)].day)}</span>
          <span>Today</span>
        </div>
      </div>
      <details className="mt-3 text-sm">
        <summary className="w-fit text-dim underline decoration-line-strong underline-offset-4 hover:text-ink">Show as a table</summary>
        <div className="mt-3 max-h-64 overflow-y-auto rounded-control border">
          <table className="w-full text-start">
            <thead className="sticky top-0 bg-sunken text-start">
              <tr>
                <th scope="col" className="px-3 py-1.5 text-start font-medium">Day</th>
                <th scope="col" className="px-3 py-1.5 text-end font-medium">Views</th>
              </tr>
            </thead>
            <tbody>
              {days.toReversed().map((day) => (
                <tr key={day.day} className="border-t">
                  <td className="px-3 py-1.5">{long(day.day)}</td>
                  <td className="px-3 py-1.5 text-end tabular-nums">{number.format(day.count)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
