import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

export function safeNext(next: string | null | undefined): string | null {
  if (!next) return null;
  if (!next.startsWith("/") || next.startsWith("//") || next.includes("\\")) {
    return null;
  }
  return next;
}

export function homeForRole(role: string | null | undefined): string {
  if (role === "admin") return "/admin/shops";
  if (role === "shopkeeper") return "/dashboard";
  return "/explore";
}

export async function resolveHome(
  supabase: SupabaseClient<Database>,
  userId: string,
): Promise<string> {
  const { data } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .single();
  return homeForRole(data?.role);
}
