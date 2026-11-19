import Image from "next/image";
import Link from "next/link";
import { ClipboardList, Package, Pencil, Store } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getLocale } from "@/lib/i18n/server";
import { dictionaries } from "@/lib/i18n/dictionaries";

const cardBtn =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 py-2.5 text-sm font-semibold transition hover:border-primary hover:text-primary";

export default async function DashboardPage() {
  const locale = await getLocale();
  const t = dictionaries[locale];

  const supabase = await createClient();
  const { data } = await supabase.rpc("get_my_shop");
  const shop = data?.[0] ?? null;

  if (!shop) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-border bg-card p-8 text-center">
        <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Store className="size-7" aria-hidden />
        </div>
        <h1 className="mt-4 text-2xl font-bold">{t.dash.noShopTitle}</h1>
        <p className="mt-2 text-muted">{t.dash.noShopBody}</p>
        <Link
          href="/dashboard/shop"
          className="mt-6 inline-flex rounded-xl bg-primary px-6 py-3 font-semibold text-primary-foreground transition hover:bg-primary-hover"
        >
          {t.dash.createShop}
        </Link>
      </div>
    );
  }

  const radiusKm = (shop.delivery_radius_m / 1000).toLocaleString(
    locale === "bn" ? "bn-BD" : "en-US",
    { minimumFractionDigits: 1, maximumFractionDigits: 1 },
  );

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold sm:text-3xl">{t.dash.title}</h1>

      <div className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-5 sm:flex-row sm:items-center sm:p-6">
        <div className="relative flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-primary/10 text-primary">
          {shop.image_url ? (
            <Image
              src={shop.image_url}
              alt=""
              fill
              sizes="96px"
              className="object-cover"
            />
          ) : (
            <Store className="size-8" aria-hidden />
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="truncate text-xl font-semibold">{shop.name}</h2>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                shop.is_approved
                  ? "bg-primary/10 text-primary"
                  : shop.review_note
                    ? "bg-danger/10 text-danger"
                    : "bg-amber-500/10 text-amber-700 dark:text-amber-400"
              }`}
            >
              {shop.is_approved
                ? t.dash.statusApproved
                : shop.review_note
                  ? t.dash.statusRejected
                  : t.dash.statusPending}
            </span>
            {shop.is_approved && (
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                  shop.is_open_now
                    ? "bg-primary/10 text-primary"
                    : "bg-foreground/10 text-muted"
                }`}
              >
                {shop.is_open_now ? t.explore.open : t.explore.closed}
              </span>
            )}
          </div>
          <p className="text-sm text-muted">
            {t.dash.deliveryRange}: {radiusKm} {t.shopForm.km}
          </p>
        </div>

        <Link href="/dashboard/shop" className={cardBtn}>
          <Pencil className="size-4" aria-hidden />
          {t.dash.editShop}
        </Link>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Link href="/dashboard/products" className={cardBtn}>
          <Package className="size-4" aria-hidden />
          {t.dash.manageProducts}
        </Link>
        <Link href="/dashboard/orders" className={cardBtn}>
          <ClipboardList className="size-4" aria-hidden />
          {t.dash.viewOrders}
        </Link>
      </div>
    </div>
  );
}
