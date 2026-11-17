"use client";

import { Check, MapPin, MessageSquare, Phone, Truck, X } from "lucide-react";
import { useLocale } from "@/components/providers/LocaleProvider";
import OrderStatusBadge from "@/components/order/OrderStatusBadge";
import { formatDateTime, formatPrice } from "@/lib/utils/format";
import type { ShopOrder } from "@/types";
import type { Enums } from "@/types/database";

type Status = Enums<"order_status">;

type Props = {
  order: ShopOrder;
  busy: boolean;
  onAction: (order: ShopOrder, status: Status) => void;
};

const primaryBtn =
  "inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30 disabled:opacity-60 sm:flex-none";
const dangerBtn =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-danger/40 px-4 py-2.5 text-sm font-semibold text-danger transition hover:bg-danger/10 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-danger/20 disabled:opacity-60";

export default function ShopOrderCard({ order, busy, onAction }: Props) {
  const { t, locale } = useLocale();
  const s = t.shopOrders;
  const nf = locale === "bn" ? "bn-BD" : "en-US";
  const shortId = order.id.slice(0, 8).toUpperCase();

  return (
    <li
      className={`flex flex-col gap-4 rounded-2xl border bg-card p-4 sm:p-5 ${
        order.status === "pending" ? "border-amber-500/50" : "border-border"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-num font-bold">#{shortId}</p>
          <p className="font-num text-xs text-muted">
            {formatDateTime(order.created_at, locale)}
          </p>
        </div>
        <OrderStatusBadge
          status={order.status}
          label={t.orders.status[order.status]}
        />
      </div>

      <div className="space-y-2 text-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-semibold">{order.customer_name || s.customer}</p>
          <a
            href={`tel:${order.phone}`}
            className="font-num inline-flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1.5 font-medium text-primary transition hover:border-primary"
          >
            <Phone className="size-4" aria-hidden />
            <span className="sr-only">{s.call}: </span>
            {order.phone}
          </a>
        </div>

        <p className="flex items-start gap-2 text-muted">
          <MapPin className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
          <span className="break-words">{order.delivery_address}</span>
        </p>

        {order.note && (
          <p className="flex items-start gap-2 rounded-lg bg-foreground/5 px-3 py-2 text-muted">
            <MessageSquare className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span className="break-words">
              <span className="sr-only">{s.note}: </span>
              {order.note}
            </span>
          </p>
        )}
      </div>

      <ul className="divide-y divide-border border-y border-border text-sm">
        {order.order_items.map((item) => (
          <li key={item.id} className="flex justify-between gap-3 py-2">
            <span className="min-w-0">
              {item.product_name}{" "}
              <span className="font-num text-muted">
                × {item.qty.toLocaleString(nf)}
              </span>
            </span>
            <span className="font-num shrink-0">
              {formatPrice(item.price_at_order * item.qty, locale)}
            </span>
          </li>
        ))}
      </ul>

      <div className="flex items-baseline justify-between gap-3">
        <span className="font-semibold">{s.total}</span>
        <span className="font-num text-xl font-bold text-primary">
          {formatPrice(order.total, locale)}
        </span>
      </div>

      {order.status === "pending" && (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => onAction(order, "accepted")}
            className={primaryBtn}
          >
            <Check className="size-4" aria-hidden />
            {s.accept}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => onAction(order, "rejected")}
            className={dangerBtn}
          >
            <X className="size-4" aria-hidden />
            {s.reject}
          </button>
        </div>
      )}

      {order.status === "accepted" && (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => onAction(order, "out_for_delivery")}
            className={primaryBtn}
          >
            <Truck className="size-4" aria-hidden />
            {s.outForDelivery}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => onAction(order, "cancelled")}
            className={dangerBtn}
          >
            <X className="size-4" aria-hidden />
            {s.cancelOrder}
          </button>
        </div>
      )}

      {order.status === "out_for_delivery" && (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => onAction(order, "delivered")}
            className={primaryBtn}
          >
            <Check className="size-4" aria-hidden />
            {s.markDelivered}
          </button>
        </div>
      )}
    </li>
  );
}
