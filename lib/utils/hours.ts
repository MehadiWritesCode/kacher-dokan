export type HourRow = { weekday: number; open: string; close: string };
export type DayState = {
  weekday: number;
  enabled: boolean;
  from: string;
  to: string;
};

// Saturday first (Bangladeshi week). Values follow Postgres dow: 0 = Sunday
export const DISPLAY_ORDER = [6, 0, 1, 2, 3, 4, 5] as const;
export const DEFAULT_FROM = "09:00";
export const DEFAULT_TO = "21:00";

export function toDayStates(rows: HourRow[]): DayState[] {
  const byDay = new Map(rows.map((r) => [r.weekday, r]));
  const hasAny = rows.length > 0;

  return DISPLAY_ORDER.map((weekday) => {
    const row = byDay.get(weekday);
    return {
      weekday,
      enabled: hasAny ? Boolean(row) : true,
      from: row?.open ?? DEFAULT_FROM,
      to: row?.close ?? DEFAULT_TO,
    };
  });
}

export function toPayload(days: DayState[]): HourRow[] {
  return days
    .filter((d) => d.enabled)
    .map((d) => ({ weekday: d.weekday, open: d.from, close: d.to }));
}

export function formatTime(hhmm: string, locale: string): string {
  const [h, m] = hhmm.split(":").map(Number);
  return new Date(2000, 0, 1, h, m).toLocaleTimeString(
    locale === "bn" ? "bn-BD" : "en-US",
    { hour: "numeric", minute: "2-digit" },
  );
}

export function dhakaWeekday(date: Date = new Date()): number {
  const name = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Dhaka",
    weekday: "short",
  }).format(date);
  return ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(name);
}
