"use client";

import { useMemo, useSyncExternalStore } from "react";
import {
  CART_EVENT,
  parseCart,
  readRawCart,
  type CartState,
} from "@/lib/cart/store";

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CART_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CART_EVENT, onChange);
  };
}

const noopSubscribe = () => () => {};

export function useCart(): {
  cart: CartState;
  count: number;
  subtotal: number;
  ready: boolean;
} {
  const raw = useSyncExternalStore(subscribe, readRawCart, () => null);
  const ready = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );

  return useMemo(() => {
    const cart = parseCart(raw);
    return {
      cart,
      count: cart.items.reduce((n, i) => n + i.qty, 0),
      subtotal: cart.items.reduce((s, i) => s + i.price * i.qty, 0),
      ready,
    };
  }, [raw, ready]);
}
