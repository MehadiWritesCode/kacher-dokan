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
