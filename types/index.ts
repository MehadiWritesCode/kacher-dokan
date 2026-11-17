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
