import Image from "next/image";
import { MapPin, Store, Truck } from "lucide-react";
import DeliveryStatus from "@/components/shop/DeliveryStatus";
import ShopHours from "@/components/shop/ShopHours";
import type { HourRow } from "@/lib/utils/hours";

export type ShopInfoData = {
  name: string;
  description: string | null;
  imageUrl: string | null;
  address: string | null;
  lat: number;
  lng: number;
  radiusM: number;
  isOpen: boolean;
};

type Labels = {
  open: string;
  closed: string;
  address: string;
  deliveryRange: string;
  radiusText: string;
};

type Props = {
  shop: ShopInfoData;
  labels: Labels;
  hours: { enabled: boolean; rows: HourRow[]; todayDow: number };
  footer?: React.ReactNode;
};

export default function ShopInfo({ shop, labels, hours, footer }: Props) {
  return (
    <div className="space-y-4">
      <div className="flex items-start gap-3 lg:flex-col lg:gap-4">
        <div className="relative flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-primary/10 text-primary lg:size-auto lg:aspect-square lg:w-full lg:rounded-2xl">
          {shop.imageUrl ? (
            <Image
              src={shop.imageUrl}
              alt=""
              fill
              priority
              sizes="(min-width: 1024px) 256px, 64px"
              className="object-cover"
            />
          ) : (
            <Store className="size-8 lg:size-14" aria-hidden />
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <h1 className="text-xl font-bold leading-tight lg:text-2xl">
              {shop.name}
            </h1>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                shop.isOpen
                  ? "bg-primary/10 text-primary"
                  : "bg-foreground/10 text-muted"
              }`}
            >
              {shop.isOpen ? labels.open : labels.closed}
            </span>
          </div>

          {shop.description && (
            <p className="line-clamp-3 text-sm text-muted">
              {shop.description}
            </p>
          )}
        </div>
      </div>

      <dl className="space-y-2 text-sm text-muted">
        {shop.address && (
          <div className="flex items-start gap-2">
            <MapPin
              className="mt-0.5 size-4 shrink-0 text-primary"
              aria-hidden
            />
            <dt className="sr-only">{labels.address}</dt>
            <dd className="min-w-0 break-words">{shop.address}</dd>
          </div>
        )}
        <div className="flex items-start gap-2">
          <Truck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
          <dt className="sr-only">{labels.deliveryRange}</dt>
          <dd className="font-num">
            {labels.deliveryRange}: {labels.radiusText}
          </dd>
        </div>
      </dl>

      <ShopHours
        enabled={hours.enabled}
        rows={hours.rows}
        todayDow={hours.todayDow}
      />

      <div className="border-t border-border pt-3">
        <DeliveryStatus lat={shop.lat} lng={shop.lng} radiusM={shop.radiusM} />
      </div>

      {footer}
    </div>
  );
}
