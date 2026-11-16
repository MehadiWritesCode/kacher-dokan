import Link from "next/link";
import { Store } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getLocale } from "@/lib/i18n/server";
import { dictionaries } from "@/lib/i18n/dictionaries";
import ProductManager from "@/components/product/ProductManager";

export default async function ProductsPage() {
  const t = dictionaries[await getLocale()];
  const supabase = await createClient();

  const { data: rows } = await supabase.rpc("get_my_shop");
  const shop = rows?.[0];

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

  const { data: products } = await supabase
    .from("products")
    .select("*")
    .eq("shop_id", shop.id)
    .order("created_at", { ascending: false });

  return <ProductManager shopId={shop.id} initialProducts={products ?? []} />;
}
