"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { useLocale } from "@/components/providers/LocaleProvider";
import { inputClass } from "@/components/ui/Field";
import ProductFilters from "@/components/product/ProductFilters";
import ProductGrid from "@/components/product/ProductGrid";
import { CATEGORY_KEYS } from "@/lib/constants/products";
import type { Tables } from "@/types/database";

type Props = {
  info: React.ReactNode;
  products: Tables<"products">[];
  shop: { id: string; name: string; isOpen: boolean };
};

export default function ShopLayout({ info, products, shop }: Props) {
  const { t, locale } = useLocale();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");

  const categories = useMemo(
    () => CATEGORY_KEYS.filter((k) => products.some((x) => x.category === k)),
    [products],
  );

  const counts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const x of products) {
      if (x.category) map[x.category] = (map[x.category] ?? 0) + 1;
    }
    return map;
  }, [products]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((x) => {
      if (q && !x.name.toLowerCase().includes(q)) return false;
      if (category && x.category !== category) return false;
      return true;
    });
  }, [products, query, category]);

  const nf = locale === "bn" ? "bn-BD" : "en-US";
  const countLabel = t.products.count.replace(
    "{n}",
    filtered.length.toLocaleString(nf),
  );

  return (
    <div className="grid gap-5 lg:grid-cols-[18rem_minmax(0,1fr)] lg:items-start lg:gap-6">
      <aside className="scroll-thin lg:sticky lg:top-20 lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto lg:rounded-2xl lg:border lg:border-border lg:bg-card lg:p-4">
        {info}
      </aside>

      <section aria-label={t.shopPage.products} className="min-w-0 space-y-4">
        {products.length > 0 && (
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative w-full sm:w-64">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-muted"
                aria-hidden
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.shopPage.searchProducts}
                aria-label={t.shopPage.searchProducts}
                className={`${inputClass} pl-11`}
              />
            </div>

            <div className="flex w-full items-center justify-between gap-3 sm:ml-auto sm:w-auto sm:justify-end">
              <p className="font-num whitespace-nowrap text-sm text-muted">
                {countLabel}
              </p>
              <ProductFilters
                category={category}
                onCategory={setCategory}
                categories={categories}
                counts={counts}
                total={products.length}
              />
            </div>
          </div>
        )}

        <ProductGrid
          products={filtered}
          hasAny={products.length > 0}
          shop={shop}
        />
      </section>
    </div>
  );
}
