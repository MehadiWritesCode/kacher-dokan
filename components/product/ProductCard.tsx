"use client";

import Image from "next/image";
import { Package, Pencil, Trash2 } from "lucide-react";
import { useLocale } from "@/components/providers/LocaleProvider";
import Switch from "@/components/ui/Switch";
import { formatPrice } from "@/lib/utils/format";
import type { CategoryKey, UnitKey } from "@/lib/constants/products";
import type { Tables } from "@/types/database";

type Props = {
  product: Tables<"products">;
  onToggleStock: () => void;
  onEdit: () => void;
  onDelete: () => void;
};

export default function ProductCard({
  product,
  onToggleStock,
  onEdit,
  onDelete,
}: Props) {
  const { t, locale } = useLocale();
  const p = t.products;

  const unit = p.units[product.unit as UnitKey] ?? product.unit;
  const category = product.category
    ? (p.categories[product.category as CategoryKey] ?? product.category)
    : null;

  return (
    <li className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4">
      <div className="flex gap-3">
        <div
          className={`relative flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-primary/10 text-primary ${
            product.in_stock ? "" : "opacity-60 grayscale"
          }`}
        >
          {product.image_url ? (
            <Image
              src={product.image_url}
              alt=""
              fill
              sizes="80px"
              className="object-cover"
            />
          ) : (
            <Package className="size-7" aria-hidden />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <h3 className="line-clamp-2 font-semibold leading-snug">
            {product.name}
          </h3>
          <p className="font-num mt-0.5 text-base font-bold text-primary">
            {formatPrice(product.price, locale)}{" "}
            <span className="text-sm font-medium text-muted">/ {unit}</span>
          </p>
          {product.stock_qty !== null && (
            <p
              className={`font-num text-xs font-medium ${
                product.stock_qty === 0
                  ? "text-danger"
                  : product.stock_qty <= 5
                    ? "text-amber-700 dark:text-amber-400"
                    : "text-muted"
              }`}
            >
              {product.stock_qty === 0
                ? p.stockOut
                : p.stockCount.replace(
                    "{n}",
                    product.stock_qty.toLocaleString(
                      locale === "bn" ? "bn-BD" : "en-US",
                    ),
                  )}
            </p>
          )}
          {category && (
            <span className="mt-1 inline-block rounded-full bg-foreground/5 px-2.5 py-0.5 text-xs font-medium text-muted">
              {category}
            </span>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-border pt-3">
        <div className="flex items-center gap-2.5">
          <Switch
            checked={product.in_stock}
            onChange={onToggleStock}
            label={product.in_stock ? p.inStock : p.outOfStock}
            disabled={product.stock_qty === 0}
          />
          <span
            className={`text-sm font-medium ${
              product.in_stock ? "text-primary" : "text-muted"
            }`}
          >
            {product.in_stock ? p.inStock : p.outOfStock}
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onEdit}
            aria-label={`${p.edit}: ${product.name}`}
            title={p.edit}
            className="flex size-9 items-center justify-center rounded-lg text-muted transition hover:bg-foreground/5 hover:text-primary"
          >
            <Pencil className="size-4" aria-hidden />
          </button>
          <button
            type="button"
            onClick={onDelete}
            aria-label={`${p.delete}: ${product.name}`}
            title={p.delete}
            className="flex size-9 items-center justify-center rounded-lg text-muted transition hover:bg-danger/10 hover:text-danger"
          >
            <Trash2 className="size-4" aria-hidden />
          </button>
        </div>
      </div>
    </li>
  );
}
