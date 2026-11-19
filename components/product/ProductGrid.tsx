"use client";

import Image from "next/image";
import { Package, SearchX } from "lucide-react";
import { useLocale } from "@/components/providers/LocaleProvider";
import AddToCart from "@/components/cart/AddToCart";
import { formatPrice } from "@/lib/utils/format";
import type { UnitKey } from "@/lib/constants/products";
import type { Tables } from "@/types/database";

type Props = {
  products: Tables<"products">[];
  hasAny: boolean;
  shop: { id: string; name: string; isOpen: boolean };
};

export default function ProductGrid({ products, hasAny, shop }: Props) {
  const { t, locale } = useLocale();
  const p = t.products;

  if (!hasAny) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-border bg-card px-6 py-14 text-center text-muted">
        <Package className="size-8" aria-hidden />
        <p>{t.shopPage.noProducts}</p>
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-2xl border border-border bg-card px-6 py-14 text-center text-muted">
        <SearchX className="size-8" aria-hidden />
        <p>{t.shopPage.noMatch}</p>
      </div>
    );
  }

  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4">
      {products.map((item) => {
        const unit = p.units[item.unit as UnitKey] ?? item.unit;
        return (
          <li
            key={item.id}
            className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card transition hover:border-primary/40 hover:shadow-md"
          >
            <div
              className={`relative flex aspect-square items-center justify-center bg-primary/10 text-primary ${
                item.in_stock ? "" : "opacity-70 grayscale"
              }`}
            >
              {item.image_url ? (
                <Image
                  src={item.image_url}
                  alt=""
                  fill
                  sizes="(min-width: 1280px) 20vw, (min-width: 640px) 28vw, 50vw"
                  className="object-cover"
                />
              ) : (
                <Package className="size-8" aria-hidden />
              )}
              {!item.in_stock && (
                <span className="absolute left-2 top-2 rounded-full bg-foreground/80 px-2.5 py-0.5 text-xs font-medium text-background">
                  {p.outOfStock}
                </span>
              )}
              {item.in_stock &&
                item.stock_qty !== null &&
                item.stock_qty <= 5 && (
                  <span className="font-num absolute left-2 top-2 rounded-full bg-amber-500 px-2.5 py-0.5 text-xs font-semibold text-white">
                    {p.lowStock.replace(
                      "{n}",
                      item.stock_qty.toLocaleString(
                        locale === "bn" ? "bn-BD" : "en-US",
                      ),
                    )}
                  </span>
                )}
            </div>

            <div className="space-y-0.5 p-3 pb-2">
              <h3 className="line-clamp-2 text-sm font-semibold leading-snug">
                {item.name}
              </h3>
              <p className="font-num text-sm font-bold text-primary">
                {formatPrice(item.price, locale)}{" "}
                <span className="text-xs font-medium text-muted">/ {unit}</span>
              </p>
            </div>

            <div className="mt-auto px-3 pb-3">
              <AddToCart shop={shop} product={item} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
