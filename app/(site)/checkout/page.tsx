import type { Metadata } from "next";
import { redirect } from "next/navigation";
import CheckoutClient from "@/components/cart/CheckoutClient";
import { createClient } from "@/lib/supabase/server";
import type { SavedAddress } from "@/types";

export const metadata: Metadata = { title: "Checkout" };

export default async function CheckoutPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/checkout");

  const [{ data: profile }, { data: addresses }] = await Promise.all([
    supabase.from("profiles").select("phone").eq("id", user.id).single(),
    supabase.rpc("list_my_addresses"),
  ]);

  return (
    <CheckoutClient
      defaultPhone={profile?.phone ?? ""}
      initialAddresses={(addresses ?? []) as unknown as SavedAddress[]}
    />
  );
}
