"use client";

import Link from "next/link";
import { Check, ShoppingCart, TriangleAlert, Undo2 } from "lucide-react";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useCart } from "@/hooks/useCart";
import { removeQty, replaceCart } from "@/lib/cart/store";
import { formatPrice } from "@/lib/utils/format";
import type { CartResult, CartResultStatus } from "@/types";

type Props = {
  results: CartResult[];
  onStatus: (productId: string, status: CartResultStatus) => void;
  onNavigate?: () => void;
};

const smallBtn =
  "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25";

export default function CartResults({ results, onStatus, onNavigate }: Props) {
  const { t, locale } = useLocale();
  const c = t.chat.cart;
  const { cart } = useCart();
  const nf = locale === "bn" ? "bn-BD" : "en-US";

  return (
    <ul className="space-y-2">
      {results.map((r) => {
        const qty = r.qty.toLocaleString(nf);

        if (r.status === "added") {
          return (
            <li
              key={r.productId}
              className="rounded-xl border border-primary/30 bg-primary/10 p-3 text-sm"
            >
              <p className="flex items-start gap-2 font-medium text-primary">
                <Check className="mt-0.5 size-4 shrink-0" aria-hidden />
                <span className="min-w-0 break-words">
                  {c.added
                    .replace("{qty}", qty)
                    .replace("{name}", () => r.name)}
                </span>
              </p>
              <p className="font-num mt-0.5 pl-6 text-xs text-muted">
                {formatPrice(r.price * r.qty, locale)} · {r.shopName}
              </p>
              <div className="mt-2 flex flex-wrap gap-2 pl-6">
                <Link
                  href="/cart"
                  onClick={onNavigate}
                  className={`${smallBtn} border-primary bg-primary text-primary-foreground hover:bg-primary-hover`}
                >
                  <ShoppingCart className="size-3.5" aria-hidden />
                  {t.cart.viewCart}
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    removeQty(r.productId, r.qty);
                    onStatus(r.productId, "undone");
                  }}
                  className={`${smallBtn} border-border bg-card hover:border-primary hover:text-primary`}
                >
                  <Undo2 className="size-3.5" aria-hidden />
                  {c.undo}
                </button>
              </div>
            </li>
          );
        }

        if (r.status === "conflict") {
          return (
            <li
              key={r.productId}
              className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-700 dark:text-amber-400"
            >
              <p className="flex items-start gap-2 font-medium">
                <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
                <span>{t.cart.switchTitle}</span>
              </p>
              <p className="mt-1 pl-6 text-xs">
                {t.cart.switchBody
                  .replace("{shop}", () => cart.shopName ?? t.cart.anotherShop)
                  .replace("{newShop}", () => r.shopName)}
              </p>
              <div className="mt-2 flex flex-wrap gap-2 pl-6">
                <button
                  type="button"
                  onClick={() => {
                    replaceCart(
                      { id: r.shopId, name: r.shopName },
                      {
                        productId: r.productId,
                        name: r.name,
                        price: r.price,
                        unit: r.unit,
                        imageUrl: r.imageUrl,
                      },
                      r.qty,
                    );
                    onStatus(r.productId, "added");
                  }}
                  className={`${smallBtn} border-primary bg-primary text-primary-foreground hover:bg-primary-hover`}
                >
                  {t.cart.switchConfirm}
                </button>
                <button
                  type="button"
                  onClick={() => onStatus(r.productId, "kept")}
                  className={`${smallBtn} border-border bg-card text-foreground hover:border-primary`}
                >
                  {t.cart.keepCart}
                </button>
              </div>
            </li>
          );
        }

        const text =
          r.status === "limit"
            ? t.cart.cartFull
            : r.status === "kept"
              ? c.kept
              : c.undone;

        return (
          <li
            key={r.productId}
            className="rounded-xl border border-border bg-background px-3 py-2 text-xs text-muted"
          >
            {r.name} · {text}
          </li>
        );
      })}
    </ul>
  );
}
