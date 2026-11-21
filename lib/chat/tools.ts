import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import {
  ADD_TO_CART_DESCRIPTION,
  ADD_TO_CART_PARAMETERS,
  executeAddToCart,
} from "@/lib/chat/cartTool";
import type { CartAction } from "@/types";

export type Point = { lat: number; lng: number };

// OpenAI-compatible tool format (used by Groq)
export type ChatTool = {
  type: "function";
  function: {
    name: string;
    description: string;
    parameters: Record<string, unknown>;
  };
};

export const TOOLS: ChatTool[] = [
  {
    type: "function",
    function: {
      name: "search_products",
      description:
        "Search products by name across approved shops. Returns matching products with product_id, price, unit, stock, the shop, and whether that shop delivers to the user's location. The query may be Bengali or English; try both if nothing is found.",
      parameters: {
        type: "object",
        properties: {
          query: {
            type: "string",
            description: "Product name or keyword, for example rice or চাল",
          },
        },
        required: ["query"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "list_nearby_shops",
      description:
        "List shops that deliver to the user's current location, nearest first. Needs the user's location.",
      parameters: { type: "object", properties: {} },
    },
  },
  {
    type: "function",
    function: {
      name: "list_shop_products",
      description:
        "List what one shop sells (up to 30 products, each with a product_id). Use a shop_id from earlier tool results.",
      parameters: {
        type: "object",
        properties: {
          shop_id: { type: "string", description: "The shop's UUID" },
        },
        required: ["shop_id"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "add_to_cart",
      description: ADD_TO_CART_DESCRIPTION,
      parameters: ADD_TO_CART_PARAMETERS,
    },
  },
];

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const km = (m: number | null) =>
  m === null ? null : Math.round((m / 1000) * 10) / 10;

export async function runTool(
  supabase: SupabaseClient<Database>,
  name: string,
  input: unknown,
  location: Point | null,
  actions: CartAction[],
): Promise<unknown> {
  const args = (input && typeof input === "object" ? input : {}) as Record<
    string,
    unknown
  >;

  switch (name) {
    case "search_products": {
      const query =
        typeof args.query === "string" ? args.query.trim().slice(0, 60) : "";
      if (query.length < 2) return { error: "query_too_short" };

      const { data, error } = await supabase.rpc("search_products", {
        p_query: query,
        p_lat: location?.lat,
        p_lng: location?.lng,
      });
      if (error) return { error: "search_failed" };

      return {
        location_used: Boolean(location),
        results: (data ?? []).map((r) => ({
          product_id: r.product_id,
          product: r.product_name,
          price_taka: r.price,
          unit: r.unit,
          in_stock: r.in_stock,
          shop_id: r.shop_id,
          shop_name: r.shop_name,
          shop_open: r.shop_open,
          distance_km: km(r.distance_m ?? null),
          delivers: r.delivers,
        })),
      };
    }

    case "list_nearby_shops": {
      if (!location) return { error: "location_required" };
      const { data, error } = await supabase.rpc("nearby_shops", {
        user_lat: location.lat,
        user_lng: location.lng,
      });
      if (error) return { error: "lookup_failed" };

      return {
        shops: (data ?? []).slice(0, 15).map((s) => ({
          shop_id: s.id,
          name: s.name,
          open: s.is_open,
          distance_km: km(s.distance_m),
          delivery_range_km: km(s.delivery_radius_m),
        })),
      };
    }

    case "list_shop_products": {
      const shopId = typeof args.shop_id === "string" ? args.shop_id : "";
      if (!UUID.test(shopId)) return { error: "invalid_shop_id" };

      const { data, error } = await supabase
        .from("products")
        .select("id, name, price, unit, in_stock, category")
        .eq("shop_id", shopId)
        .order("in_stock", { ascending: false })
        .order("name")
        .limit(30);
      if (error) return { error: "lookup_failed" };

      return {
        products: (data ?? []).map((p) => ({
          product_id: p.id,
          product: p.name,
          price_taka: p.price,
          unit: p.unit,
          in_stock: p.in_stock,
          category: p.category,
        })),
      };
    }

    case "add_to_cart":
      return executeAddToCart(supabase, args, location, actions);

    default:
      return { error: "unknown_tool" };
  }
}
