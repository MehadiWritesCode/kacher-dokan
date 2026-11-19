"use client";

import { useLocale } from "@/components/providers/LocaleProvider";
import { inputClass } from "@/components/ui/Field";
import Switch from "@/components/ui/Switch";
import type { DayState } from "@/lib/utils/hours";

type Props = {
  enabled: boolean;
  onEnabled: (value: boolean) => void;
  days: DayState[];
  onChange: (days: DayState[]) => void;
};

export default function HoursEditor({
  enabled,
  onEnabled,
  days,
  onChange,
}: Props) {
  const { t } = useLocale();
  const h = t.hours;

  function patch(weekday: number, change: Partial<DayState>) {
    onChange(
      days.map((d) => (d.weekday === weekday ? { ...d, ...change } : d)),
    );
  }

  function copyToAll() {
    const source = days.find((d) => d.enabled);
    if (!source) return;
    onChange(
      days.map((d) =>
        d.enabled ? { ...d, from: source.from, to: source.to } : d,
      ),
    );
  }

  const timeClass = `${inputClass} w-[7.5rem] px-3 py-2 text-sm`;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-medium">{h.useSchedule}</p>
          {!enabled && <p className="text-xs text-muted">{h.manualNote}</p>}
        </div>
        <Switch checked={enabled} onChange={onEnabled} label={h.useSchedule} />
      </div>

      {enabled && (
        <>
          <ul className="divide-y divide-border rounded-xl border border-border">
            {days.map((d) => {
              const dayName = h.days[d.weekday];
              return (
                <li
                  key={d.weekday}
                  className="flex flex-wrap items-center gap-x-3 gap-y-2 px-3 py-3"
                >
                  <span className="w-24 shrink-0 text-sm font-medium">
                    {dayName}
                  </span>
                  <Switch
                    checked={d.enabled}
                    onChange={(value) => patch(d.weekday, { enabled: value })}
                    label={`${h.open}: ${dayName}`}
                  />

                  {d.enabled ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="time"
                        step={300}
                        value={d.from}
                        aria-label={`${h.from}: ${dayName}`}
                        onChange={(e) =>
                          e.target.value &&
                          patch(d.weekday, { from: e.target.value })
                        }
                        className={timeClass}
                      />
                      <span aria-hidden className="text-muted">
                        –
                      </span>
                      <input
                        type="time"
                        step={300}
                        value={d.to}
                        aria-label={`${h.to}: ${dayName}`}
                        onChange={(e) =>
                          e.target.value &&
                          patch(d.weekday, { to: e.target.value })
                        }
                        className={timeClass}
                      />
                      {d.to === d.from ? (
                        <span className="text-xs text-muted">{h.allDay}</span>
                      ) : d.to < d.from ? (
                        <span className="text-xs text-muted">{h.nextDay}</span>
                      ) : null}
                    </div>
                  ) : (
                    <span className="text-sm text-muted">{h.closedDay}</span>
                  )}
                </li>
              );
            })}
          </ul>

          <button
            type="button"
            onClick={copyToAll}
            className="text-sm font-semibold text-primary hover:underline"
          >
            {h.applyAll}
          </button>
        </>
      )}
    </div>
  );
}
