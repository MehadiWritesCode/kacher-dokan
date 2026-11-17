import { Check } from "lucide-react";
import type { Enums } from "@/types/database";

const FLOW = ["pending", "accepted", "out_for_delivery", "delivered"] as const;
type Step = (typeof FLOW)[number];

export default function OrderTimeline({
  status,
  labels,
}: {
  status: Enums<"order_status">;
  labels: Record<Step, string>;
}) {
  const current = FLOW.indexOf(status as Step);
  const pct = (Math.max(current, 0) / (FLOW.length - 1)) * 100;

  return (
    <ol className="relative grid grid-cols-4">
      <span
        aria-hidden
        className="absolute left-[12.5%] right-[12.5%] top-4 h-0.5 bg-border"
      />
      <span
        aria-hidden
        className="absolute left-[12.5%] top-4 h-0.5 bg-primary transition-all"
        style={{ width: `${pct * 0.75}%` }}
      />
      {FLOW.map((step, i) => {
        const done = i <= current;
        return (
          <li
            key={step}
            aria-current={i === current ? "step" : undefined}
            className="relative flex flex-col items-center gap-2 text-center"
          >
            <span
              className={`flex size-8 items-center justify-center rounded-full border-2 text-sm font-bold ${
                done
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-muted"
              }`}
            >
              {done ? <Check className="size-4" aria-hidden /> : i + 1}
            </span>
            <span
              className={`text-xs leading-tight sm:text-sm ${
                i === current ? "font-semibold text-foreground" : "text-muted"
              }`}
            >
              {labels[step]}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
