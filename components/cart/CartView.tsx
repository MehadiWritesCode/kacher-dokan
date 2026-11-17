"use client";

import Image from "next/image";
import Link from "next/link";
import {
  MapPin,
  Package,
  ShoppingCart,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import { useLocale } from "@/components/providers/LocaleProvider";
import QtyStepper from "@/components/cart/QtyStepper";
import { useCart } from "@/hooks/useCart";
import { useCartCheck } from "@/hooks/useCartCheck";
import { useSavedLocation } from "@/hooks/useSavedLocation";
import { MAX_QTY, clearCart, removeItem, setQty } from "@/lib/cart/store";
import type { UnitKey } from "@/lib/constants/products";
import { distanceM } from "@/lib/utils/geo";
import { formatPrice } from "@/lib/utils/format";

function Notice({
  tone,
  children,
}: {
  tone: "warn" | "info";
  children: React.ReactNode;
}) {
  return (
    <div
      className={`flex items-start gap-2 rounded-xl border px-3 py-2.5 text-sm ${
        tone === "warn"
          ? "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400"
          : "border-border bg-background text-muted"
      }`}
    >
      {tone === "warn" ? (
        <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
      ) : (
        <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden />
      )}
      <div className="min-w-0 space-y-1">{children}</div>
    </div>
  );
}

export default function CartView() {
  const { t, locale } = useLocale();
  const c = t.cart;
  const { cart, count, ready } = useCart();
  const check = useCartCheck(cart.shopId, cart.items);
  const saved = useSavedLocation();
  const nf = locale === "bn" ? "bn-BD" : "en-US";

  if (!ready) {
    return (
      <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
        <div className="h-64 animate-pulse rounded-2xl bg-border/50" />
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <div className="mx-auto w-full max-w-xl px-4 py-12 sm:px-6">
        <div className="rounded-2xl border border-border bg-card p-8 text-center">
          <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary">
            <ShoppingCart className="size-7" aria-hidden />
          </div>
          <h1 className="mt-4 text-2xl font-bold">{c.empty}</h1>
          <p className="mt-2 text-muted">{c.emptyBody}</p>
          <Link
            href="/explore"
            className="mt-6 inline-flex rounded-xl bg-primary px-6 py-3 font-semibold text-primary-foreground transition hover:bg-primary-hover"
          >
            {c.browse}
          </Link>
        </div>
      </div>
    );
  }

  const shop = check.shop;
  const closed = Boolean(shop && !shop.isOpen);
  const outOfRange = Boolean(
    saved &&
    shop &&
    distanceM(saved, { lat: shop.lat, lng: shop.lng }) > shop.radiusM,
  );
  const blocked =
    check.hasUnavailable || check.shopMissing || closed || outOfRange;
  const itemsLabel =
    count === 1 ? c.itemOne : c.items.replace("{n}", count.toLocaleString(nf));

  function removeUnavailable() {
    check.lines
      .filter((l) => !l.available)
      .forEach((l) => removeItem(l.item.productId));
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-5 px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold sm:text-3xl">{c.title}</h1>
          <p className="text-sm text-muted">
            {c.from}:{" "}
            {cart.shopId ? (
              <Link
                href={`/shop/${cart.shopId}`}
                className="font-medium text-primary hover:underline"
              >
                {shop?.name ?? cart.shopName}
              </Link>
            ) : (
              cart.shopName
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={clearCart}
          className="text-sm font-medium text-danger hover:underline"
        >
          {c.clear}
        </button>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
        <ul className="space-y-3">
          {check.lines.map((l) => {
            const unit = t.products.units[l.unit as UnitKey] ?? l.unit;
            return (
              <li
                key={l.item.productId}
                className="flex gap-3 rounded-2xl border border-border bg-card p-3 sm:p-4"
              >
                <div
                  className={`relative flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-primary/10 text-primary sm:size-20 ${
                    l.available ? "" : "opacity-60 grayscale"
                  }`}
                >
                  {l.imageUrl ? (
                    <Image
                      src={l.imageUrl}
                      alt=""
                      fill
                      sizes="80px"
                      className="object-cover"
                    />
                  ) : (
                    <Package className="size-6" aria-hidden />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="line-clamp-2 font-semibold leading-snug">
                      {l.name}
                    </h3>
                    <button
                      type="button"
                      onClick={() => removeItem(l.item.productId)}
                      aria-label={`${c.remove}: ${l.name}`}
                      title={c.remove}
                      className="flex size-8 shrink-0 items-center justify-center rounded-lg text-muted transition hover:bg-danger/10 hover:text-danger"
                    >
                      <Trash2 className="size-4" aria-hidden />
                    </button>
                  </div>

                  <p className="font-num text-sm text-muted">
                    {formatPrice(l.price, locale)} / {unit}
                  </p>
                  {l.priceChanged && (
                    <p className="font-num text-xs text-amber-700 dark:text-amber-400">
                      {c.priceUpdated.replace(
                        "{p}",
                        formatPrice(l.price, locale),
                      )}
                    </p>
                  )}

                  {l.available ? (
                    <div className="mt-2 flex items-center justify-between gap-3">
                      <QtyStepper
                        value={l.item.qty}
                        max={MAX_QTY}
                        decLabel={c.decrease}
                        incLabel={c.increase}
                        onChange={(next) => setQty(l.item.productId, next)}
                      />
                      <p className="font-num font-bold text-primary">
                        {formatPrice(l.price * l.item.qty, locale)}
                      </p>
                    </div>
                  ) : (
                    <p className="mt-2 text-sm font-medium text-danger">
                      {c.unavailableNote}
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>

        <aside className="space-y-4 rounded-2xl border border-border bg-card p-4 sm:p-5 lg:sticky lg:top-20">
          <div className="space-y-1.5 text-sm">
            <div className="flex justify-between gap-3">
              <span className="text-muted">{c.subtotal}</span>
              <span className="font-num text-muted">{itemsLabel}</span>
            </div>
            <div className="flex items-baseline justify-between gap-3 border-t border-border pt-3">
              <span className="font-semibold">{c.subtotal}</span>
              <span className="font-num text-2xl font-bold text-primary">
                {formatPrice(check.total, locale)}
              </span>
            </div>
          </div>

          <div className="rounded-xl bg-primary/5 px-3 py-2.5 text-sm">
            <p className="font-semibold text-primary">{c.payment}</p>
            <p className="text-muted">{c.paymentNote}</p>
          </div>

          <div className="space-y-2">
            {check.loading && (
              <p className="text-xs text-muted">{c.checking}</p>
            )}
            {check.failed && <Notice tone="warn">{c.checkFailed}</Notice>}
            {check.shopMissing && <Notice tone="warn">{c.shopGone}</Notice>}
            {closed && <Notice tone="warn">{c.shopClosed}</Notice>}
            {outOfRange && <Notice tone="warn">{c.outOfRange}</Notice>}
            {check.hasUnavailable && !check.shopMissing && (
              <Notice tone="warn">
                <button
                  type="button"
                  onClick={removeUnavailable}
                  className="font-semibold underline"
                >
                  {c.removeUnavailable}
                </button>
              </Notice>
            )}
            {!saved && (
              <Notice tone="info">
                <p>{c.noLocation}</p>
                <Link
                  href="/explore"
                  className="font-semibold text-primary hover:underline"
                >
                  {c.setLocation}
                </Link>
              </Notice>
            )}
          </div>

          {blocked ? (
            <button
              type="button"
              disabled
              className="w-full cursor-not-allowed rounded-xl bg-primary px-4 py-3 font-semibold text-primary-foreground opacity-50"
            >
              {c.checkout}
            </button>
          ) : (
            <Link
              href="/checkout"
              className="block w-full rounded-xl bg-primary px-4 py-3 text-center font-semibold text-primary-foreground transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30"
            >
              {c.checkout}
            </Link>
          )}
        </aside>
      </div>
    </div>
  );
}
