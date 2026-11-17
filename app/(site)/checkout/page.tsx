import type { Metadata } from "next";
import { redirect } from "next/navigation";
import CheckoutClient from "@/components/cart/CheckoutClient";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Checkout" };

export default async function CheckoutPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/checkout");

  const { data: profile } = await supabase
    .from("profiles")
    .select("phone")
    .eq("id", user.id)
    .single();

  return <CheckoutClient defaultPhone={profile?.phone ?? ""} />;
}
