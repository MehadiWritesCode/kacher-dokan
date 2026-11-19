"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { useLocale } from "@/components/providers/LocaleProvider";
import Modal from "@/components/ui/Modal";
import QtyStepper from "@/components/cart/QtyStepper";
import { useCart } from "@/hooks/useCart";
import { MAX_QTY, addToCart, replaceCart, setQty } from "@/lib/cart/store";
import type { Tables } from "@/types/database";

type Props = {
  shop: { id: string; name: string; isOpen: boolean };
  product: Tables<"products">;
};

const disabledBtn =
  "w-full cursor-not-allowed rounded-xl border border-border bg-foreground/5 px-3 py-2 text-sm font-semibold text-muted";

export default function AddToCart({ shop, product }: Props) {
  const { t } = useLocale();
  const c = t.cart;
  const { cart } = useCart();
  const [conflict, setConflict] = useState(false);
  const [full, setFull] = useState(false);

  const qty =
    cart.shopId === shop.id
      ? (cart.items.find((i) => i.productId === product.id)?.qty ?? 0)
      : 0;

  const payload = {
    productId: product.id,
    name: product.name,
    price: product.price,
    unit: product.unit,
    imageUrl: product.image_url,
  };

  if (!product.in_stock) {
    return (
      <button type="button" disabled className={disabledBtn}>
        {t.products.outOfStock}
      </button>
    );
  }
  if (!shop.isOpen) {
    return (
      <button type="button" disabled className={disabledBtn}>
        {t.explore.closed}
      </button>
    );
  }

  function add() {
    setFull(false);
    const result = addToCart(shop, payload);
    if (result === "conflict") setConflict(true);
    if (result === "limit") setFull(true);
  }

  return (
    <div className="space-y-1.5">
      {qty > 0 ? (
        <QtyStepper
          fullWidth
          value={qty}
          max={Math.min(MAX_QTY, product.stock_qty ?? MAX_QTY)}
          decLabel={c.decrease}
          incLabel={c.increase}
          onChange={(next) => setQty(product.id, next)}
        />
      ) : (
        <button
          type="button"
          onClick={add}
          className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30"
        >
          <Plus className="size-4" aria-hidden />
          {c.add}
        </button>
      )}

      {full && <p className="text-xs text-danger">{c.cartFull}</p>}

      {conflict && (
        <Modal
          open
          onClose={() => setConflict(false)}
          title={c.switchTitle}
          closeLabel={t.products.close}
        >
          <div className="space-y-5">
            <p className="text-muted">
              {c.switchBody
                .replace("{shop}", cart.shopName ?? c.anotherShop)
                .replace("{newShop}", shop.name)}
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setConflict(false)}
                className="rounded-xl border border-border bg-card px-4 py-2.5 text-sm font-semibold transition hover:bg-foreground/5"
              >
                {c.keepCart}
              </button>
              <button
                type="button"
                onClick={() => {
                  replaceCart(shop, payload);
                  setConflict(false);
                }}
                className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary-hover"
              >
                {c.switchConfirm}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
