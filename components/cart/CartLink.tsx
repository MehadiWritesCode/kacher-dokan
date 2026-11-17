"use client";

import Link from "next/link";
import { ShoppingCart } from "lucide-react";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useCart } from "@/hooks/useCart";

export default function CartLink() {
  const { t, locale } = useLocale();
  const { count } = useCart();
  const nf = locale === "bn" ? "bn-BD" : "en-US";
  const badge =
    count > 99 ? `${(99).toLocaleString(nf)}+` : count.toLocaleString(nf);

  return (
    <Link
      href="/cart"
      aria-label={count > 0 ? `${t.cart.openCart} (${badge})` : t.cart.openCart}
      title={t.cart.openCart}
      className="relative flex size-10 items-center justify-center rounded-full border border-border bg-card text-foreground transition hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
    >
      <ShoppingCart className="size-5" aria-hidden />
      {count > 0 && (
        <span className="font-num absolute -right-1 -top-1 flex min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[11px] font-bold leading-5 text-primary-foreground">
          {badge}
        </span>
      )}
    </Link>
  );
}
