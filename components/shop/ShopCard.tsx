"use client";

import Image from "next/image";
import Link from "next/link";
import { ChevronRight, Store } from "lucide-react";
import { useLocale } from "@/components/providers/LocaleProvider";
import { formatDistance, formatKm } from "@/lib/utils/format";
import type { NearbyShop } from "@/types";

type Props = {
  shop: NearbyShop;
  selected: boolean;
  onSelect: (id: string | null) => void;
};

export default function ShopCard({ shop, selected, onSelect }: Props) {
  const { t, locale } = useLocale();
  const e = t.explore;
  const km = t.shopForm.km;

  const distance = formatDistance(shop.distance_m, locale, {
    m: e.meter,
    km,
  });
  const radius = `${formatKm(shop.delivery_radius_m, locale)} ${km}`;

  return (
    <li
      id={`shop-card-${shop.id}`}
      onMouseEnter={() => onSelect(shop.id)}
      onMouseLeave={() => onSelect(null)}
    >
      <Link
        href={`/shop/${shop.id}`}
        onFocus={() => onSelect(shop.id)}
        onBlur={() => onSelect(null)}
        className={`flex items-center gap-3 rounded-2xl border bg-card p-3 transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25 ${
          selected
            ? "border-primary shadow-md"
            : "border-border hover:border-primary/50"
        } ${shop.is_open ? "" : "opacity-75"}`}
      >
        <div className="relative flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-primary/10 text-primary">
          {shop.image_url ? (
            <Image
              src={shop.image_url}
              alt=""
              fill
              sizes="80px"
              className="object-cover"
            />
          ) : (
            <Store className="size-7" aria-hidden />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h3 className="truncate font-semibold">{shop.name}</h3>
            <span
              className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                shop.is_open
                  ? "bg-primary/10 text-primary"
                  : "bg-foreground/10 text-muted"
              }`}
            >
              {shop.is_open ? e.open : e.closed}
            </span>
          </div>
          <p className="font-num mt-0.5 text-sm text-muted">
            {e.away.replace("{d}", distance)}
          </p>
          <p className="font-num text-xs text-muted">
            {e.deliversWithin.replace("{r}", radius)}
          </p>
        </div>

        <ChevronRight className="size-5 shrink-0 text-muted" aria-hidden />
      </Link>
    </li>
  );
}
