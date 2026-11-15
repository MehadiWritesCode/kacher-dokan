"use client";

import { Check, X } from "lucide-react";
import { useLocale } from "@/components/providers/LocaleProvider";
import type { PasswordStrength as Strength } from "@/lib/auth/password";

const barColor = [
  "bg-danger",
  "bg-danger",
  "bg-amber-500",
  "bg-lime-500",
  "bg-primary",
];
const textColor = [
  "text-danger",
  "text-danger",
  "text-amber-600",
  "text-lime-600",
  "text-primary",
];

export default function PasswordStrength({
  password,
  strength,
}: {
  password: string;
  strength: Strength;
}) {
  const { t } = useLocale();
  if (!password) return null;

  const { score, checks } = strength;
  const s = t.auth.strength;

  const rules: { ok: boolean; label: string }[] = [
    { ok: checks.length, label: s.rules.length },
    { ok: checks.lower, label: s.rules.lower },
    { ok: checks.upper, label: s.rules.upper },
    { ok: checks.number, label: s.rules.number },
    { ok: checks.symbol, label: s.rules.symbol },
  ];
  if (!checks.notCommon) rules.push({ ok: false, label: s.rules.notCommon });

  return (
    <div className="space-y-2" aria-live="polite">
      <div className="flex items-center gap-3">
        <div
          role="progressbar"
          aria-label={s.label}
          aria-valuemin={0}
          aria-valuemax={4}
          aria-valuenow={score}
          className="flex flex-1 gap-1"
        >
          {[1, 2, 3, 4].map((i) => (
            <span
              key={i}
              className={`h-1.5 flex-1 rounded-full transition-colors ${
                i <= score ? barColor[score] : "bg-border"
              }`}
            />
          ))}
        </div>
        <span className={`text-xs font-medium ${textColor[score]}`}>
          {s.levels[score]}
        </span>
      </div>

      <ul className="grid gap-1 text-xs sm:grid-cols-2">
        {rules.map((r) => (
          <li
            key={r.label}
            className={`flex items-center gap-1.5 ${
              r.ok ? "text-primary" : "text-muted"
            }`}
          >
            {r.ok ? (
              <Check className="size-3.5 shrink-0" aria-hidden />
            ) : (
              <X className="size-3.5 shrink-0" aria-hidden />
            )}
            {r.label}
          </li>
        ))}
      </ul>
    </div>
  );
}
