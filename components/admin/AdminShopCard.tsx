"use client";

import Image from "next/image";
import Link from "next/link";
import {
  Check,
  ExternalLink,
  Mail,
  MapPin,
  Package,
  Phone,
  ReceiptText,
  Store,
  Truck,
  X,
} from "lucide-react";
import { useLocale } from "@/components/providers/LocaleProvider";
import { formatDateTime, formatKm } from "@/lib/utils/format";
import type { AdminShop } from "@/types";

type Mode = "pending" | "approved" | "rejected";

type Props = {
  shop: AdminShop;
  mode: Mode;
  busy: boolean;
  onApprove: (shop: AdminShop) => void;
  onReject: (shop: AdminShop) => void;
};

const approveBtn =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30 disabled:opacity-60";
const dangerBtn =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-danger/40 px-4 py-2.5 text-sm font-semibold text-danger transition hover:bg-danger/10 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-danger/20 disabled:opacity-60";
const linkBtn =
  "inline-flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1.5 text-sm font-medium transition hover:border-primary hover:text-primary";

export default function AdminShopCard({
  shop,
  mode,
  busy,
  onApprove,
  onReject,
}: Props) {
  const { t, locale } = useLocale();
  const a = t.adminShops;
  const nf = locale === "bn" ? "bn-BD" : "en-US";
  const mapUrl = `https://www.openstreetmap.org/?mlat=${shop.lat}&mlon=${shop.lng}#map=17/${shop.lat}/${shop.lng}`;

  return (
    <li className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 sm:p-5">
      <div className="flex items-start gap-3">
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

        <div className="min-w-0 flex-1 space-y-1">
          <h2 className="truncate text-lg font-semibold">{shop.name}</h2>
          {shop.description && (
            <p className="line-clamp-2 text-sm text-muted">
              {shop.description}
            </p>
          )}
          <p className="font-num text-xs text-muted">
            {a.submitted}: {formatDateTime(shop.created_at, locale)}
          </p>
        </div>
      </div>

      <dl className="space-y-2 text-sm">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <dt className="sr-only">{a.owner}</dt>
          <dd className="font-semibold">{shop.owner_name || a.owner}</dd>
          {shop.owner_phone && (
            <dd>
              <a
                href={`tel:${shop.owner_phone}`}
                className="font-num inline-flex items-center gap-1.5 text-primary hover:underline"
              >
                <Phone className="size-4" aria-hidden />
                {shop.owner_phone}
              </a>
            </dd>
          )}
          {shop.owner_email && (
            <dd className="min-w-0">
              <a
                href={`mailto:${shop.owner_email}`}
                className="inline-flex max-w-full items-center gap-1.5 text-primary hover:underline"
              >
                <Mail className="size-4 shrink-0" aria-hidden />
                <span className="truncate">{shop.owner_email}</span>
              </a>
            </dd>
          )}
        </div>

        {shop.address && (
          <div className="flex items-start gap-2 text-muted">
            <MapPin
              className="mt-0.5 size-4 shrink-0 text-primary"
              aria-hidden
            />
            <dd className="break-words">{shop.address}</dd>
          </div>
        )}

        <div className="font-num flex flex-wrap gap-x-5 gap-y-1 text-muted">
          <span className="inline-flex items-center gap-1.5">
            <Truck className="size-4 text-primary" aria-hidden />
            {a.range}: {formatKm(shop.delivery_radius_m, locale)}{" "}
            {t.shopForm.km}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Package className="size-4 text-primary" aria-hidden />
            {a.products}: {Number(shop.product_count).toLocaleString(nf)}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <ReceiptText className="size-4 text-primary" aria-hidden />
            {a.orders}: {Number(shop.order_count).toLocaleString(nf)}
          </span>
        </div>
      </dl>

      {mode !== "pending" && shop.review_note && (
        <p className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
          <span className="font-semibold">{a.reason}: </span>
          {shop.review_note}
        </p>
      )}
      {mode !== "pending" && shop.reviewed_at && (
        <p className="font-num text-xs text-muted">
          {a.reviewed}: {formatDateTime(shop.reviewed_at, locale)}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
        <a
          href={mapUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={linkBtn}
        >
          <MapPin className="size-4" aria-hidden />
          {a.openMap}
          <ExternalLink className="size-3.5" aria-hidden />
        </a>
        <Link href={`/shop/${shop.id}`} className={linkBtn}>
          <Store className="size-4" aria-hidden />
          {a.viewShop}
        </Link>

        <div className="ml-auto flex flex-wrap gap-2">
          {mode === "pending" && (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={() => onReject(shop)}
                className={dangerBtn}
              >
                <X className="size-4" aria-hidden />
                {a.reject}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => onApprove(shop)}
                className={approveBtn}
              >
                <Check className="size-4" aria-hidden />
                {a.approve}
              </button>
            </>
          )}
          {mode === "approved" && (
            <button
              type="button"
              disabled={busy}
              onClick={() => onReject(shop)}
              className={dangerBtn}
            >
              <X className="size-4" aria-hidden />
              {a.suspend}
            </button>
          )}
          {mode === "rejected" && (
            <button
              type="button"
              disabled={busy}
              onClick={() => onApprove(shop)}
              className={approveBtn}
            >
              <Check className="size-4" aria-hidden />
              {a.approveAgain}
            </button>
          )}
        </div>
      </div>
    </li>
  );
}
