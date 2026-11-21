export type CartItem = {
  productId: string;
  name: string;
  price: number;
  unit: string;
  imageUrl: string | null;
  qty: number;
};

export type CartState = {
  shopId: string | null;
  shopName: string | null;
  items: CartItem[];
};

export type CartProduct = Omit<CartItem, "qty">;
export type AddResult = "ok" | "conflict" | "limit";

export const EMPTY_CART: CartState = {
  shopId: null,
  shopName: null,
  items: [],
};
export const MAX_QTY = 50;
export const MAX_LINES = 30;

export const CART_KEY = "kacher-dokan:cart";
export const CART_EVENT = "kacher-dokan:cart-change";

let memoryRaw: string | null = null;

export function readRawCart(): string | null {
  try {
    const value = localStorage.getItem(CART_KEY);
    if (value !== null) return value;
  } catch {
    // Storage unavailable, fall back to memory
  }
  return memoryRaw;
}

function isItem(v: unknown): v is CartItem {
  if (typeof v !== "object" || v === null) return false;
  const i = v as Record<string, unknown>;
  return (
    typeof i.productId === "string" &&
    typeof i.name === "string" &&
    typeof i.price === "number" &&
    Number.isFinite(i.price) &&
    typeof i.unit === "string" &&
    (i.imageUrl === null || typeof i.imageUrl === "string") &&
    typeof i.qty === "number" &&
    Number.isFinite(i.qty)
  );
}

export function parseCart(raw: string | null): CartState {
  if (!raw) return EMPTY_CART;
  try {
    const v = JSON.parse(raw) as Partial<CartState>;
    if (typeof v.shopId !== "string" || !Array.isArray(v.items)) {
      return EMPTY_CART;
    }
    const items = v.items
      .filter(isItem)
      .slice(0, MAX_LINES)
      .map((i) => ({
        ...i,
        qty: Math.min(MAX_QTY, Math.max(1, Math.floor(i.qty))),
      }));
    if (items.length === 0) return EMPTY_CART;
    return {
      shopId: v.shopId,
      shopName: typeof v.shopName === "string" ? v.shopName : null,
      items,
    };
  } catch {
    return EMPTY_CART;
  }
}

function write(state: CartState) {
  const raw = JSON.stringify(state);
  memoryRaw = raw;
  try {
    localStorage.setItem(CART_KEY, raw);
  } catch {
    // Memory copy is used instead
  }
  window.dispatchEvent(new Event(CART_EVENT));
}

function current() {
  return parseCart(readRawCart());
}

export function addToCart(
  shop: { id: string; name: string },
  product: CartProduct,
  qty = 1,
): AddResult {
  const cart = current();
  if (cart.shopId && cart.shopId !== shop.id) return "conflict";

  const existing = cart.items.find((i) => i.productId === product.productId);
  if (!existing && cart.items.length >= MAX_LINES) return "limit";

  const items = existing
    ? cart.items.map((i) =>
        i.productId === product.productId
          ? { ...i, ...product, qty: Math.min(MAX_QTY, i.qty + qty) }
          : i,
      )
    : [...cart.items, { ...product, qty: Math.min(MAX_QTY, qty) }];

  write({ shopId: shop.id, shopName: shop.name, items });
  return "ok";
}

export function replaceCart(
  shop: { id: string; name: string },
  product: CartProduct,
  qty = 1,
) {
  write({
    shopId: shop.id,
    shopName: shop.name,
    items: [{ ...product, qty: Math.min(MAX_QTY, qty) }],
  });
}

export function setQty(productId: string, qty: number) {
  const cart = current();
  const items =
    qty <= 0
      ? cart.items.filter((i) => i.productId !== productId)
      : cart.items.map((i) =>
          i.productId === productId
            ? { ...i, qty: Math.min(MAX_QTY, Math.floor(qty)) }
            : i,
        );
  write(items.length === 0 ? EMPTY_CART : { ...cart, items });
}

export function removeItem(productId: string) {
  setQty(productId, 0);
}

export function clearCart() {
  write(EMPTY_CART);
}

export function removeQty(productId: string, qty: number) {
  const line = current().items.find((i) => i.productId === productId);
  if (line) setQty(productId, line.qty - qty);
}
