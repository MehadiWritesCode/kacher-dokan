import { cache } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, TriangleAlert } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getLocale } from "@/lib/i18n/server";
import { dictionaries } from "@/lib/i18n/dictionaries";
import { formatKm } from "@/lib/utils/format";
import ShopInfo from "@/components/shop/ShopInfo";
import ShopLayout from "@/components/shop/ShopLayout";
import CartBar from "@/components/cart/CartBar";
import MessageShopButton from "@/components/messages/MessageShopButton";
import { dhakaWeekday, type HourRow } from "@/lib/utils/hours";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const getShop = cache(async (id: string) => {
  if (!UUID.test(id)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_shop", { p_id: id });
  if (error) return null;
  return data?.[0] ?? null;
});

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const shop = await getShop(id);
  return { title: shop?.name ?? "Shop" };
}

export default async function ShopPage({ params }: Props) {
  const { id } = await params;
  const shop = await getShop(id);
  if (!shop) notFound();

  const locale = await getLocale();
  const t = dictionaries[locale];
  const sp = t.shopPage;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data: products } = await supabase
    .from("products")
    .select("*")
    .eq("shop_id", shop.id)
    .order("in_stock", { ascending: false })
    .order("name");

  const radiusText = `${formatKm(shop.delivery_radius_m, locale)} ${t.shopForm.km}`;

  return (
    <div className="mx-auto w-full max-w-7xl space-y-4 px-4 pb-24 pt-5 sm:px-6">
      <Link
        href="/explore"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted transition hover:text-primary"
      >
        <ArrowLeft className="size-4" aria-hidden />
        {sp.back}
      </Link>

      {!shop.is_approved && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-700 dark:text-amber-400">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          {sp.pendingPreview}
        </div>
      )}

      {!shop.is_open && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-700 dark:text-amber-400">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          {sp.closedBanner}
        </div>
      )}

      <ShopLayout
        products={products ?? []}
        shop={{ id: shop.id, name: shop.name, isOpen: shop.is_open }}
        info={
          <ShopInfo
            shop={{
              name: shop.name,
              description: shop.description,
              imageUrl: shop.image_url,
              address: shop.address,
              lat: shop.lat,
              lng: shop.lng,
              radiusM: shop.delivery_radius_m,
              isOpen: shop.is_open,
            }}
            labels={{
              open: t.explore.open,
              closed: t.explore.closed,
              address: sp.address,
              deliveryRange: sp.deliveryRange,
              radiusText,
            }}
            hours={{
              enabled: shop.hours_enabled,
              rows: (shop.hours ?? []) as unknown as HourRow[],
              todayDow: dhakaWeekday(),
            }}
            footer={
              shop.is_owner ? null : (
                <MessageShopButton shopId={shop.id} loggedIn={Boolean(user)} />
              )
            }
          />
        }
      />
      <CartBar shopId={shop.id} />
    </div>
  );
}
