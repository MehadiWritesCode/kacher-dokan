import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import {
  ADD_TO_CART_DESCRIPTION,
  ADD_TO_CART_PARAMETERS,
  executeAddToCart,
} from "@/lib/chat/cartTool";
import type { CartAction } from "@/types";

export type Point = { lat: number; lng: number };

// Collected while the tools run: validated cart actions and products shown
export type ToolContext = { actions: CartAction[]; shown: Set<string> };

export const MAX_SHOWN = 15;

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
        "Search products by keyword across approved shops. Send ONLY the product keywords exactly as the user typed them (keep the spelling and script; names are often Banglish like 'miniket chal'). Any matching word counts. If nothing matches, the result contains a small 'catalog' of available products: pick the item that matches in meaning or spelling (for example Bengali script vs Banglish). Each result has a product_id, price, unit, stock, the shop, and whether it delivers to the user.",
      parameters: {
        type: "object",
        properties: {
          query: {
            type: "string",
            description: "Product keywords only, for example miniket or চাল",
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

type Row =
  Database["public"]["Functions"]["search_products"]["Returns"][number];

function mapRow(r: Row) {
  return {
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
  };
}

function remember(ctx: ToolContext, ids: string[]) {
  for (const id of ids) {
    if (ctx.shown.size >= MAX_SHOWN) return;
    ctx.shown.add(id);
  }
}

export async function runTool(
  supabase: SupabaseClient<Database>,
  name: string,
  input: unknown,
  location: Point | null,
  ctx: ToolContext,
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

      const rows = data ?? [];
      if (rows.length > 0) {
        remember(
          ctx,
          rows.map((r) => r.product_id),
        );
        return { location_used: Boolean(location), results: rows.map(mapRow) };
      }

      // No direct match: let the model match spelling or script itself
      const { data: catalog } = await supabase.rpc("browse_products", {
        p_lat: location?.lat,
        p_lng: location?.lng,
      });
      const items = (catalog ?? []) as Row[];
      remember(
        ctx,
        items.map((r) => r.product_id),
      );

      return {
        location_used: Boolean(location),
        results: [],
        note: "No direct match for this keyword. The catalog lists available products. If one clearly matches what the user wants (the same product written in another script or spelling), use it. Otherwise say nothing matched.",
        catalog: items.map(mapRow),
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

      const rows = data ?? [];
      remember(
        ctx,
        rows.map((p) => p.id),
      );
      return {
        products: rows.map((p) => ({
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
      return executeAddToCart(supabase, args, location, ctx.actions);

    default:
      return { error: "unknown_tool" };
  }
}
