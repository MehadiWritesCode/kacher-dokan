"use client";

import { ChevronDown, Clock } from "lucide-react";
import { useLocale } from "@/components/providers/LocaleProvider";
import { DISPLAY_ORDER, formatTime, type HourRow } from "@/lib/utils/hours";

type Props = { enabled: boolean; rows: HourRow[]; todayDow: number };

export default function ShopHours({ enabled, rows, todayDow }: Props) {
  const { t, locale } = useLocale();
  const h = t.hours;

  if (!enabled || rows.length === 0) return null;

  const byDay = new Map(rows.map((r) => [r.weekday, r]));

  function range(row: HourRow | undefined): string {
    if (!row) return h.closedDay;
    if (row.open === row.close) return h.allDay;
    const base = `${formatTime(row.open, locale)} – ${formatTime(row.close, locale)}`;
    return row.close < row.open ? `${base} (${h.nextDayShort})` : base;
  }

  return (
    <details className="group rounded-lg border border-border bg-background text-sm">
      <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-2 [&::-webkit-details-marker]:hidden">
        <Clock className="size-4 shrink-0 text-primary" aria-hidden />
        <span className="font-num min-w-0 flex-1">
          {h.today}: {range(byDay.get(todayDow))}
        </span>
        <ChevronDown
          className="size-4 shrink-0 text-muted transition group-open:rotate-180"
          aria-hidden
        />
      </summary>
      <ul className="space-y-1 border-t border-border px-3 py-2">
        {DISPLAY_ORDER.map((d) => (
          <li
            key={d}
            className={`font-num flex justify-between gap-3 ${
              d === todayDow ? "font-semibold text-primary" : "text-muted"
            }`}
          >
            <span>{h.days[d]}</span>
            <span>{range(byDay.get(d))}</span>
          </li>
        ))}
      </ul>
    </details>
  );
}
