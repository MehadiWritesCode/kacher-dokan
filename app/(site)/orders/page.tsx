import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronRight, ClipboardList, Store } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getLocale } from "@/lib/i18n/server";
import { dictionaries } from "@/lib/i18n/dictionaries";
import { formatDateTime, formatPrice } from "@/lib/utils/format";
import { first } from "@/lib/utils/relation";
import OrderStatusBadge from "@/components/order/OrderStatusBadge";

export const metadata: Metadata = { title: "My orders" };

export default async function OrdersPage() {
  const locale = await getLocale();
  const t = dictionaries[locale];
  const o = t.orders;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/orders");

  const { data: orders } = await supabase
    .from("orders")
    .select("id, status, total, created_at, shops(name, image_url)")
    .eq("customer_id", user.id)
    .order("created_at", { ascending: false })
    .limit(50);

  return (
    <div className="mx-auto w-full max-w-3xl space-y-5 px-4 py-6 sm:px-6">
      <h1 className="text-2xl font-bold sm:text-3xl">{o.title}</h1>

      {!orders || orders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-14 text-center">
          <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary">
            <ClipboardList className="size-7" aria-hidden />
          </div>
          <h2 className="mt-4 text-lg font-semibold">{o.empty}</h2>
          <p className="mt-1 text-muted">{o.emptyBody}</p>
          <Link
            href="/explore"
            className="mt-5 inline-flex rounded-xl bg-primary px-5 py-2.5 font-semibold text-primary-foreground transition hover:bg-primary-hover"
          >
            {o.browse}
          </Link>
        </div>
      ) : (
        <ul className="space-y-3">
          {orders.map((order) => {
            const shop = first(order.shops);
            return (
              <li key={order.id}>
                <Link
                  href={`/orders/${order.id}`}
                  className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3 transition hover:border-primary/50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25 sm:p-4"
                >
                  <div className="relative flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-primary/10 text-primary">
                    {shop?.image_url ? (
                      <Image
                        src={shop.image_url}
                        alt=""
                        fill
                        sizes="56px"
                        className="object-cover"
                      />
                    ) : (
                      <Store className="size-6" aria-hidden />
                    )}
                  </div>

                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="truncate font-semibold">
                        {shop?.name ?? o.shop}
                      </h2>
                      <OrderStatusBadge
                        status={order.status}
                        label={o.status[order.status]}
                      />
                    </div>
                    <p className="font-num text-xs text-muted">
                      {formatDateTime(order.created_at, locale)}
                    </p>
                    <p className="font-num text-sm font-bold text-primary">
                      {formatPrice(order.total, locale)}
                    </p>
                  </div>

                  <ChevronRight
                    className="size-5 shrink-0 text-muted"
                    aria-hidden
                  />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
