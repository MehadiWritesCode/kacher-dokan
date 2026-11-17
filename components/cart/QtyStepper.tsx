"use client";

import { Minus, Plus } from "lucide-react";
import { useLocale } from "@/components/providers/LocaleProvider";

type Props = {
  value: number;
  onChange: (next: number) => void;
  max: number;
  decLabel: string;
  incLabel: string;
  fullWidth?: boolean;
};

const btn =
  "flex size-9 items-center justify-center text-primary transition hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25 disabled:opacity-40 disabled:hover:bg-transparent";

export default function QtyStepper({
  value,
  onChange,
  max,
  decLabel,
  incLabel,
  fullWidth,
}: Props) {
  const { locale } = useLocale();
  const nf = locale === "bn" ? "bn-BD" : "en-US";

  return (
    <div
      className={`${
        fullWidth ? "flex w-full justify-between" : "inline-flex"
      } items-center rounded-xl border border-border bg-card`}
    >
      <button
        type="button"
        onClick={() => onChange(value - 1)}
        aria-label={decLabel}
        className={`${btn} rounded-l-xl`}
      >
        <Minus className="size-4" aria-hidden />
      </button>
      <span
        aria-live="polite"
        className="font-num min-w-9 px-1 text-center text-sm font-bold"
      >
        {value.toLocaleString(nf)}
      </span>
      <button
        type="button"
        onClick={() => onChange(value + 1)}
        disabled={value >= max}
        aria-label={incLabel}
        className={`${btn} rounded-r-xl`}
      >
        <Plus className="size-4" aria-hidden />
      </button>
    </div>
  );
}
