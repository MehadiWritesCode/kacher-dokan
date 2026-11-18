import type { Metadata } from "next";
import AdminShopsBoard from "@/components/admin/AdminShopsBoard";
import { createClient } from "@/lib/supabase/server";
import type { AdminShop } from "@/types";

export const metadata: Metadata = { title: "Shop approvals" };

export default async function AdminShopsPage() {
  const supabase = await createClient();
  const { data } = await supabase.rpc("admin_list_shops");

  return (
    <AdminShopsBoard initialShops={(data ?? []) as unknown as AdminShop[]} />
  );
}
