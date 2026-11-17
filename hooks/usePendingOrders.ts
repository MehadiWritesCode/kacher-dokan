"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function usePendingOrders(shopId: string | null): number {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!shopId) return;
    const id = shopId;
    const supabase = createClient();
    let cancelled = false;

    async function refresh() {
      const { count: n, error } = await supabase
        .from("orders")
        .select("id", { count: "exact", head: true })
        .eq("shop_id", id)
        .eq("status", "pending");
      if (!cancelled && !error) setCount(n ?? 0);
    }

    void refresh();

    const channel = supabase
      .channel(`pending-${id}-${Math.random().toString(36).slice(2)}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "orders",
          filter: `shop_id=eq.${id}`,
        },
        () => void refresh(),
      )
      .subscribe();

    return () => {
      cancelled = true;
      void supabase.removeChannel(channel);
    };
  }, [shopId]);

  return shopId ? count : 0;
}
