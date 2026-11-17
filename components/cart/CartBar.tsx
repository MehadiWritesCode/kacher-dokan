"use client";

import Link from "next/link";
import { ShoppingCart } from "lucide-react";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useCart } from "@/hooks/useCart";
import { formatPrice } from "@/lib/utils/format";

export default function CartBar({ shopId }: { shopId: string }) {
  const { t, locale } = useLocale();
  const { cart, count, subtotal, ready } = useCart();

  if (!ready || cart.shopId !== shopId || count === 0) return null;

  const nf = locale === "bn" ? "bn-BD" : "en-US";
  const itemsLabel =
    count === 1
      ? t.cart.itemOne
      : t.cart.items.replace("{n}", count.toLocaleString(nf));

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
      <Link
        href="/cart"
        className="pointer-events-auto mx-auto flex max-w-md items-center justify-between gap-3 rounded-2xl bg-primary px-5 py-3.5 text-primary-foreground shadow-xl transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/40"
      >
        <span className="flex items-center gap-2 font-semibold">
          <ShoppingCart className="size-5" aria-hidden />
          {t.cart.viewCart}
        </span>
        <span className="font-num text-sm font-semibold">
          {itemsLabel} · {formatPrice(subtotal, locale)}
        </span>
      </Link>
    </div>
  );
}
