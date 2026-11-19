"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { MAX_QTY, type CartItem } from "@/lib/cart/store";
import type { Tables } from "@/types/database";

export type ShopSummary = {
  id: string;
  name: string;
  lat: number;
  lng: number;
  radiusM: number;
  isOpen: boolean;
};

export type CheckedLine = {
  item: CartItem;
  name: string;
  imageUrl: string | null;
  unit: string;
  price: number;
  available: boolean;
  priceChanged: boolean;
  stock: number | null;
  maxQty: number;
  overStock: boolean;
};

type Fetched = {
  key: string;
  shop: ShopSummary | null;
  products: Tables<"products">[];
  failed: boolean;
};

export function useCartCheck(shopId: string | null, items: CartItem[]) {
  const ids = useMemo(
    () =>
      items
        .map((i) => i.productId)
        .sort()
        .join(","),
    [items],
  );
  const key = shopId && ids ? `${shopId}|${ids}` : null;
  const [data, setData] = useState<Fetched | null>(null);

  useEffect(() => {
    if (!shopId || !key) return;
    let cancelled = false;
    const supabase = createClient();

    Promise.all([
      supabase.rpc("get_shop", { p_id: shopId }),
      supabase
        .from("products")
        .select("*")
        .in("id", ids.split(","))
        .eq("shop_id", shopId),
    ]).then(
      ([shopRes, prodRes]) => {
        if (cancelled) return;
        const row = shopRes.data?.[0];
        setData({
          key,
          failed: Boolean(shopRes.error || prodRes.error),
          shop: row
            ? {
                id: row.id,
                name: row.name,
                lat: row.lat,
                lng: row.lng,
                radiusM: row.delivery_radius_m,
                isOpen: row.is_open,
              }
            : null,
          products: prodRes.data ?? [],
        });
      },
      () => {
        if (!cancelled)
          setData({ key, failed: true, shop: null, products: [] });
      },
    );

    return () => {
      cancelled = true;
    };
  }, [shopId, key, ids]);

  const fetched = key !== null && data?.key === key ? data : null;
  const loading = key !== null && fetched === null;
  const failed = fetched?.failed ?? false;
  const shop = fetched?.shop ?? null;
  const shopMissing =
    fetched !== null && !fetched.failed && fetched.shop === null;

  const lines = useMemo<CheckedLine[]>(() => {
    const verified = fetched && !fetched.failed ? fetched : null;
    const byId = verified
      ? new Map(verified.products.map((p) => [p.id, p]))
      : null;

    return items.map((item) => {
      const base = {
        item,
        name: item.name,
        imageUrl: item.imageUrl,
        unit: item.unit,
        price: item.price,
        priceChanged: false,
        stock: null,
        maxQty: MAX_QTY,
        overStock: false,
      };

      if (!verified || !byId) return { ...base, available: true };

      const p = byId.get(item.productId);
      if (!p || !p.in_stock || verified.shop === null) {
        return { ...base, available: false };
      }

      const stock = p.stock_qty;
      return {
        item,
        name: p.name,
        imageUrl: p.image_url,
        unit: p.unit,
        price: p.price,
        available: true,
        priceChanged: p.price !== item.price,
        stock,
        maxQty: Math.min(MAX_QTY, stock ?? MAX_QTY),
        overStock: stock !== null && item.qty > stock,
      };
    });
  }, [items, fetched]);

  const total = lines.reduce(
    (sum, l) => (l.available ? sum + l.price * l.item.qty : sum),
    0,
  );

  return {
    loading,
    failed,
    shop,
    shopMissing,
    lines,
    total,
    hasUnavailable: lines.some((l) => !l.available),
    hasOverStock: lines.some((l) => l.available && l.overStock),
  };
}
