import { createClient } from "@/lib/supabase/server";
import NavbarClient from "./NavbarClient";

function pickAvatar(...sources: Array<Record<string, unknown> | undefined>) {
  for (const s of sources) {
    if (!s) continue;
    for (const key of ["avatar_url", "picture"]) {
      const v = s[key];
      if (typeof v === "string" && v.startsWith("http")) return v;
    }
  }
  return null;
}

export default async function Navbar() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return <NavbarClient user={null} />;

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, role")
    .eq("id", user.id)
    .single();

  let shopId: string | null = null;
  if (profile?.role === "shopkeeper") {
    const { data: shops } = await supabase.rpc("get_my_shop");
    shopId = shops?.[0]?.id ?? null;
  }

  const avatarUrl = pickAvatar(
    user.user_metadata,
    ...(user.identities ?? []).map((i) => i.identity_data),
  );

  console.log("[navbar] avatarUrl =", avatarUrl);

  return (
    <NavbarClient
      user={{
        name: profile?.full_name || user.email?.split("@")[0] || "",
        email: user.email ?? "",
        role: profile?.role ?? "customer",
        avatarUrl,
        shopId,
      }}
    />
  );
}
