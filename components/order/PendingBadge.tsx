"use client";

import { useLocale } from "@/components/providers/LocaleProvider";
import { usePendingOrders } from "@/hooks/usePendingOrders";

export default function PendingBadge({ shopId }: { shopId: string }) {
  const { t, locale } = useLocale();
  const count = usePendingOrders(shopId);
  if (count === 0) return null;

  const nf = locale === "bn" ? "bn-BD" : "en-US";
  const shown =
    count > 99 ? `${(99).toLocaleString(nf)}+` : count.toLocaleString(nf);

  return (
    <span
      aria-label={t.shopOrders.newBadge.replace(
        "{n}",
        count.toLocaleString(nf),
      )}
      className="font-num ml-1.5 inline-flex min-w-5 items-center justify-center rounded-full bg-danger px-1.5 text-[11px] font-bold leading-5 text-white"
    >
      {shown}
    </span>
  );
}
