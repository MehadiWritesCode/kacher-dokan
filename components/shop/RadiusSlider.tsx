"use client";

import { useId } from "react";
import { useLocale } from "@/components/providers/LocaleProvider";
import { formatKm } from "@/lib/utils/format";

export const MIN_RADIUS = 200;
export const MAX_RADIUS = 10000;
export const RADIUS_STEP = 100;

type Props = {
  value: number;
  onChange: (value: number) => void;
  presets?: number[];
  compact?: boolean;
};

export default function RadiusSlider({
  value,
  onChange,
  presets,
  compact = false,
}: Props) {
  const { t, locale } = useLocale();
  const s = t.shopForm;
  const id = useId();

  const pct = ((value - MIN_RADIUS) / (MAX_RADIUS - MIN_RADIUS)) * 100;
  const km = (m: number) => formatKm(m, locale);

  return (
    <div className={compact ? "space-y-2" : "space-y-3"}>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-sm font-medium">
          {s.radius}
        </label>
        <span
          className={`font-num font-bold text-primary ${
            compact ? "text-lg" : "text-2xl"
          }`}
        >
          {km(value)}{" "}
          <span
            className={
              compact ? "text-sm font-semibold" : "text-base font-semibold"
            }
          >
            {s.km}
          </span>
        </span>
      </div>

      <input
        id={id}
        type="range"
        min={MIN_RADIUS}
        max={MAX_RADIUS}
        step={RADIUS_STEP}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-valuetext={`${km(value)} ${s.km}`}
        className="range-primary w-full"
        style={{
          background: `linear-gradient(to right, var(--primary) ${pct}%, var(--border) ${pct}%)`,
        }}
      />

      {!compact && (
        <div className="font-num flex justify-between text-xs text-muted">
          <span>
            {km(MIN_RADIUS)} {s.km}
          </span>
          <span>
            {km(MAX_RADIUS)} {s.km}
          </span>
        </div>
      )}

      {presets && presets.length > 0 && (
        <div>
          <p className="mb-2 text-xs font-medium text-muted">{s.presets}</p>
          <div className="flex flex-wrap gap-2">
            {presets.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => onChange(p)}
                aria-pressed={value === p}
                className={`font-num rounded-full border px-4 py-1 text-sm font-semibold transition ${
                  value === p
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card hover:border-primary hover:text-primary"
                }`}
              >
                {km(p)} {s.km}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
