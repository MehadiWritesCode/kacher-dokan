import type { Enums } from "@/types/database";

export type NearbyShop = {
  id: string;
  name: string;
  image_url: string | null;
  lat: number;
  lng: number;
  delivery_radius_m: number;
  is_open: boolean;
  distance_m: number;
};

export type ShopOrder = {
  id: string;
  status: Enums<"order_status">;
  total: number;
  created_at: string;
  customer_name: string | null;
  phone: string;
  delivery_address: string;
  note: string | null;
  order_items: {
    id: string;
    product_name: string;
    qty: number;
    price_at_order: number;
  }[];
};

export type AdminShop = {
  id: string;
  name: string;
  description: string | null;
  image_url: string | null;
  address: string | null;
  lat: number;
  lng: number;
  delivery_radius_m: number;
  is_open: boolean;
  is_approved: boolean;
  review_note: string | null;
  reviewed_at: string | null;
  created_at: string;
  owner_name: string | null;
  owner_phone: string | null;
  owner_email: string | null;
  product_count: number;
  order_count: number;
};

export type SavedAddress = {
  id: string;
  label: string | null;
  details: string;
  lat: number;
  lng: number;
  is_default: boolean;
};

export type ConversationRow = {
  id: string;
  shop_id: string;
  shop_name: string;
  shop_image_url: string | null;
  customer_name: string | null;
  as_shop: boolean;
  last_message_at: string;
  last_message_preview: string | null;
  unread: number;
};

export type ConversationHeader = {
  id: string;
  shop_id: string;
  shop_name: string;
  shop_image_url: string | null;
  customer_id: string;
  customer_name: string | null;
  as_shop: boolean;
};

export type DirectMessage = {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  created_at: string;
};

export type CartAction = {
  productId: string;
  shopId: string;
  shopName: string;
  name: string;
  price: number;
  unit: string;
  imageUrl: string | null;
  qty: number;
};

export type CartResultStatus =
  | "added"
  | "undone"
  | "conflict"
  | "kept"
  | "limit";

export type CartResult = CartAction & { status: CartResultStatus };
