"use client";

import Link from "next/link";
import { CircleCheck, MapPin, TriangleAlert } from "lucide-react";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useSavedLocation } from "@/hooks/useSavedLocation";
import { distanceM } from "@/lib/utils/geo";
import { formatDistance, formatKm } from "@/lib/utils/format";

type Props = { lat: number; lng: number; radiusM: number };

export default function DeliveryStatus({ lat, lng, radiusM }: Props) {
  const { t, locale } = useLocale();
  const sp = t.shopPage;
  const km = t.shopForm.km;
  const saved = useSavedLocation();

  if (!saved) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm">
        <span className="flex items-center gap-2 text-muted">
          <MapPin className="size-4 shrink-0" aria-hidden />
          {sp.setLocation}
        </span>
        <Link
          href="/explore"
          className="whitespace-nowrap font-semibold text-primary hover:underline"
        >
          {sp.setLocationCta}
        </Link>
      </div>
    );
  }

  const d = distanceM(saved, { lat, lng });
  const dist = formatDistance(d, locale, { m: t.explore.meter, km });
  const radius = `${formatKm(radiusM, locale)} ${km}`;
  const inRange = d <= radiusM;

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm">
      <span
        className={`flex items-start gap-2 ${
          inRange ? "text-primary" : "text-amber-700 dark:text-amber-400"
        }`}
      >
        {inRange ? (
          <CircleCheck className="mt-0.5 size-4 shrink-0" aria-hidden />
        ) : (
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
        )}
        <span className="font-num">
          {inRange
            ? sp.inRange.replace("{d}", dist)
            : sp.outOfRange.replace("{d}", dist).replace("{r}", radius)}
        </span>
      </span>
      <Link
        href="/explore"
        className="whitespace-nowrap font-semibold text-primary hover:underline"
      >
        {sp.changeLocation}
      </Link>
    </div>
  );
}
