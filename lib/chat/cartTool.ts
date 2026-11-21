import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import type { CartAction } from "@/types";
import { distanceM } from "@/lib/utils/geo";

export const MAX_ADD_QTY = 20;
export const MAX_ACTIONS = 5;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const ADD_TO_CART_DESCRIPTION =
  "Add a product to the user's cart. Only call this when the user clearly asks to add, buy or order a specific product. Use a product_id from search_products or list_shop_products. The user still reviews the cart and checks out themselves.";

// JSON Schema for the arguments (works for Groq / OpenAI-style function calling)
export const ADD_TO_CART_PARAMETERS: Record<string, unknown> = {
  type: "object",
  properties: {
    product_id: {
      type: "string",
      description: "The product's UUID from earlier tool results",
    },
    quantity: {
      type: "integer",
      minimum: 1,
      maximum: MAX_ADD_QTY,
      description: "How many units to add. Defaults to 1.",
    },
  },
  required: ["product_id"],
};

type Point = { lat: number; lng: number };

function toArgs(input: unknown): Record<string, unknown> {
  let value = input;
  if (typeof value === "string") {
    try {
      value = JSON.parse(value);
    } catch {
      return {};
    }
  }
  return value && typeof value === "object"
    ? (value as Record<string, unknown>)
    : {};
}

export async function executeAddToCart(
  supabase: SupabaseClient<Database>,
  input: unknown,
  location: Point | null,
  actions: CartAction[],
): Promise<unknown> {
  const args = toArgs(input);

  const productId = typeof args.product_id === "string" ? args.product_id : "";
  if (!UUID.test(productId)) return { error: "invalid_product_id" };

  const asked =
    typeof args.quantity === "number" ? Math.floor(args.quantity) : 1;
  const qty = Math.min(MAX_ADD_QTY, Math.max(1, asked));

  // Everything below comes from the database, never from the model
  const { data: product } = await supabase
    .from("products")
    .select("id, name, price, unit, image_url, in_stock, stock_qty, shop_id")
    .eq("id", productId)
    .maybeSingle();
  if (!product) return { error: "product_not_found" };
  if (!product.in_stock)
    return { error: "out_of_stock", product: product.name };
  if (product.stock_qty !== null && qty > product.stock_qty) {
    return {
      error: "not_enough_stock",
      product: product.name,
      available: product.stock_qty,
    };
  }

  const { data: shops } = await supabase.rpc("get_shop", {
    p_id: product.shop_id,
  });
  const shop = shops?.[0];
  if (!shop || !shop.is_approved) return { error: "shop_unavailable" };
  if (shop.is_owner) return { error: "own_shop" };
  if (!shop.is_open) return { error: "shop_closed", shop_name: shop.name };

  const delivers = location
    ? distanceM(location, { lat: shop.lat, lng: shop.lng }) <=
      shop.delivery_radius_m
    : null;

  // No awaits from here to the push, so parallel calls can't both slip through
  if (actions.length >= MAX_ACTIONS) return { error: "too_many_items" };
  if (actions.some((a) => a.productId === product.id)) {
    return { error: "already_added_this_turn" };
  }

  actions.push({
    productId: product.id,
    shopId: shop.id,
    shopName: shop.name,
    name: product.name,
    price: product.price,
    unit: product.unit,
    imageUrl: product.image_url,
    qty,
  });

  return {
    added: true,
    product: product.name,
    quantity: qty,
    unit: product.unit,
    price_taka: product.price,
    line_total_taka: product.price * qty,
    shop_id: shop.id,
    shop_name: shop.name,
    delivers_to_user_location: delivers,
    note: "Added to the user's cart. The user still has to review it and check out.",
  };
}
