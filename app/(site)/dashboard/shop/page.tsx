import { createClient } from "@/lib/supabase/server";
import ShopForm, { type ShopData } from "@/components/shop/ShopForm";
import type { HourRow } from "@/lib/utils/hours";

export default async function ShopSettingsPage() {
  const supabase = await createClient();
  const { data } = await supabase.rpc("get_my_shop");
  const row = data?.[0];

  const initial: ShopData | null = row
    ? {
        id: row.id,
        name: row.name,
        description: row.description ?? null,
        imageUrl: row.image_url ?? null,
        address: row.address ?? null,
        lat: row.lat,
        lng: row.lng,
        radiusM: row.delivery_radius_m,
        isOpen: row.is_open,
        isApproved: row.is_approved,
        reviewNote: row.review_note ?? null,
        hoursEnabled: row.hours_enabled,
        hours: (row.hours ?? []) as unknown as HourRow[],
        isOpenNow: row.is_open_now,
      }
    : null;

  return <ShopForm initial={initial} />;
}
