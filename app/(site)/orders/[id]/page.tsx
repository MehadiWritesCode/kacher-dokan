import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, CircleCheck, TriangleAlert } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getLocale } from "@/lib/i18n/server";
import { dictionaries } from "@/lib/i18n/dictionaries";
import { formatDateTime, formatPrice } from "@/lib/utils/format";
import { first } from "@/lib/utils/relation";
import OrderStatusBadge from "@/components/order/OrderStatusBadge";
import OrderTimeline from "@/components/order/OrderTimeline";
import CancelOrderButton from "@/components/order/CancelOrderButton";
import OrderRealtime from "@/components/order/OrderRealtime";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const metadata: Metadata = { title: "Order" };

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ placed?: string }>;
};

export default async function OrderPage({ params, searchParams }: Props) {
  const { id } = await params;
  const { placed } = await searchParams;
  if (!UUID.test(id)) notFound();

  const locale = await getLocale();
  const t = dictionaries[locale];
  const o = t.orders;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=/orders/${id}`);

  const { data: order } = await supabase
    .from("orders")
    .select(
      "id, status, total, delivery_address, phone, note, created_at, shop_id, shops(name), order_items(id, product_name, qty, price_at_order)",
    )
    .eq("id", id)
    .maybeSingle();

  if (!order) notFound();

  const shop = first(order.shops);
  const nf = locale === "bn" ? "bn-BD" : "en-US";
  const shortId = order.id.slice(0, 8).toUpperCase();
  const active =
    order.status === "pending" ||
    order.status === "accepted" ||
    order.status === "out_for_delivery";

  const details: { label: string; value: string }[] = [
    { label: o.deliveryTo, value: order.delivery_address },
    { label: o.phone, value: order.phone },
    ...(order.note ? [{ label: o.note, value: order.note }] : []),
    { label: o.payment, value: o.cod },
    { label: o.placedOn, value: formatDateTime(order.created_at, locale) },
  ];

  return (
    <div className="mx-auto w-full max-w-3xl space-y-5 px-4 py-6 sm:px-6">
      {active && <OrderRealtime orderId={order.id} />}

      <Link
        href="/orders"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted transition hover:text-primary"
      >
        <ArrowLeft className="size-4" aria-hidden />
        {o.back}
      </Link>

      {placed === "1" && (
        <div className="flex items-start gap-3 rounded-xl border border-primary/30 bg-primary/10 px-4 py-3 text-primary">
          <CircleCheck className="mt-0.5 size-5 shrink-0" aria-hidden />
          <div>
            <p className="font-semibold">{o.placedTitle}</p>
            <p className="text-sm">{o.placedBody}</p>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-num text-2xl font-bold">
            {o.order} #{shortId}
          </h1>
          {shop && (
            <Link
              href={`/shop/${order.shop_id}`}
              className="text-sm font-medium text-primary hover:underline"
            >
              {shop.name}
            </Link>
          )}
        </div>
        <OrderStatusBadge
          status={order.status}
          label={o.status[order.status]}
        />
      </div>

      <section className="rounded-2xl border border-border bg-card p-4 sm:p-6">
        {order.status === "rejected" || order.status === "cancelled" ? (
          <div className="flex items-start gap-3 text-sm text-muted">
            <TriangleAlert
              className="mt-0.5 size-5 shrink-0 text-danger"
              aria-hidden
            />
            <p>
              {order.status === "rejected" ? o.rejectedBody : o.cancelledBody}
            </p>
          </div>
        ) : (
          <OrderTimeline status={order.status} labels={o.steps} />
        )}
      </section>

      <section className="rounded-2xl border border-border bg-card p-4 sm:p-6">
        <h2 className="text-base font-semibold">{o.items}</h2>
        <ul className="mt-3 divide-y divide-border">
          {order.order_items.map((item) => (
            <li
              key={item.id}
              className="flex justify-between gap-3 py-2.5 text-sm"
            >
              <span className="min-w-0">
                {item.product_name}{" "}
                <span className="font-num text-muted">
                  × {item.qty.toLocaleString(nf)}
                </span>
              </span>
              <span className="font-num shrink-0 font-medium">
                {formatPrice(item.price_at_order * item.qty, locale)}
              </span>
            </li>
          ))}
        </ul>
        <div className="mt-2 flex items-baseline justify-between gap-3 border-t border-border pt-3">
          <span className="font-semibold">{o.total}</span>
          <span className="font-num text-2xl font-bold text-primary">
            {formatPrice(order.total, locale)}
          </span>
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-card p-4 sm:p-6">
        <dl className="space-y-3 text-sm">
          {details.map((d) => (
            <div key={d.label} className="grid gap-1 sm:grid-cols-[9rem_1fr]">
              <dt className="text-muted">{d.label}</dt>
              <dd className="break-words">{d.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      {order.status === "pending" && <CancelOrderButton orderId={order.id} />}
    </div>
  );
}
