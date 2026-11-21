import { addToCart } from "@/lib/cart/store";
import type { CartAction, CartResult } from "@/types";

function isAction(v: unknown): v is CartAction {
  if (typeof v !== "object" || v === null) return false;
  const a = v as Record<string, unknown>;
  return (
    typeof a.productId === "string" &&
    typeof a.shopId === "string" &&
    typeof a.shopName === "string" &&
    typeof a.name === "string" &&
    typeof a.price === "number" &&
    Number.isFinite(a.price) &&
    typeof a.unit === "string" &&
    (a.imageUrl === null || typeof a.imageUrl === "string") &&
    typeof a.qty === "number" &&
    Number.isInteger(a.qty) &&
    a.qty >= 1 &&
    a.qty <= 20
  );
}

export function applyCartActions(raw: unknown): CartResult[] {
  if (!Array.isArray(raw)) return [];

  const results: CartResult[] = [];
  for (const item of raw.slice(0, 5)) {
    if (!isAction(item)) continue;

    const outcome = addToCart(
      { id: item.shopId, name: item.shopName },
      {
        productId: item.productId,
        name: item.name,
        price: item.price,
        unit: item.unit,
        imageUrl: item.imageUrl,
      },
      item.qty,
    );
    results.push({ ...item, status: outcome === "ok" ? "added" : outcome });
  }
  return results;
}
