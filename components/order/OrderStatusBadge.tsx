import type { Enums } from "@/types/database";

const styles: Record<Enums<"order_status">, string> = {
  pending: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
  accepted: "bg-sky-500/10 text-sky-700 dark:text-sky-400",
  out_for_delivery: "bg-indigo-500/10 text-indigo-700 dark:text-indigo-400",
  delivered: "bg-primary/10 text-primary",
  rejected: "bg-danger/10 text-danger",
  cancelled: "bg-foreground/10 text-muted",
};

export default function OrderStatusBadge({
  status,
  label,
}: {
  status: Enums<"order_status">;
  label: string;
}) {
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${styles[status]}`}
    >
      {label}
    </span>
  );
}
