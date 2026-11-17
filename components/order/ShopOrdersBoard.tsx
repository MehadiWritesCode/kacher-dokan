"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Bell, BellOff, ClipboardList, TriangleAlert } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useLocale } from "@/components/providers/LocaleProvider";
import Modal from "@/components/ui/Modal";
import ShopOrderCard from "@/components/order/ShopOrderCard";
import { useSoundPref } from "@/hooks/useSoundPref";
import { SHOP_ORDER_SELECT } from "@/lib/utils/orders";
import { playChime, unlockAudio } from "@/lib/utils/sound";
import type { ShopOrder } from "@/types";
import type { Enums } from "@/types/database";

type Status = Enums<"order_status">;
type Tab = "new" | "active" | "history";
type Live = "connecting" | "live" | "offline";

const TAB_STATUSES: Record<Tab, Status[]> = {
  new: ["pending"],
  active: ["accepted", "out_for_delivery"],
  history: ["delivered", "rejected", "cancelled"],
};

const TABS: Tab[] = ["new", "active", "history"];

function upsertOrder(list: ShopOrder[], order: ShopOrder): ShopOrder[] {
  return list.some((o) => o.id === order.id)
    ? list.map((o) => (o.id === order.id ? order : o))
    : [order, ...list];
}

type Props = {
  shopId: string;
  initialOrders: ShopOrder[];
};

export default function ShopOrdersBoard({ shopId, initialOrders }: Props) {
  const { t, locale } = useLocale();
  const s = t.shopOrders;
  const nf = locale === "bn" ? "bn-BD" : "en-US";

  const [orders, setOrders] = useState<ShopOrder[]>(initialOrders);
  const [tab, setTab] = useState<Tab>("new");
  const [live, setLive] = useState<Live>("connecting");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [confirm, setConfirm] = useState<{
    id: string;
    status: "rejected" | "cancelled";
  } | null>(null);
  const [soundOn, setSoundOn] = useSoundPref();

  const soundRef = useRef(soundOn);
  const knownRef = useRef(new Set(initialOrders.map((o) => o.id)));
  const connectedOnce = useRef(false);

  useEffect(() => {
    soundRef.current = soundOn;
  }, [soundOn]);

  const fetchOne = useCallback(
    async (id: string) => {
      const { data } = await createClient()
        .from("orders")
        .select(SHOP_ORDER_SELECT)
        .eq("id", id)
        .eq("shop_id", shopId)
        .maybeSingle();
      return (data as unknown as ShopOrder | null) ?? null;
    },
    [shopId],
  );

  const refreshAll = useCallback(async () => {
    const { data } = await createClient()
      .from("orders")
      .select(SHOP_ORDER_SELECT)
      .eq("shop_id", shopId)
      .order("created_at", { ascending: false })
      .limit(100);
    if (!data) return;
    const list = data as unknown as ShopOrder[];
    list.forEach((o) => knownRef.current.add(o.id));
    setOrders(list);
  }, [shopId]);

  useEffect(() => {
    const supabase = createClient();

    const channel = supabase
      .channel(`shop-orders-${shopId}-${Math.random().toString(36).slice(2)}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "orders",
          filter: `shop_id=eq.${shopId}`,
        },
        (payload) => {
          const id = (payload.new as { id?: string } | null)?.id;
          if (!id) return;

          // Mark as known before fetching so duplicate events don't chime twice
          const fresh = !knownRef.current.has(id);
          knownRef.current.add(id);

          void fetchOne(id).then((order) => {
            if (!order) return;
            setOrders((list) => upsertOrder(list, order));
            if (fresh && order.status === "pending" && soundRef.current) {
              playChime();
            }
          });
        },
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          setLive("live");
          if (connectedOnce.current) void refreshAll();
          connectedOnce.current = true;
        } else if (
          status === "CHANNEL_ERROR" ||
          status === "TIMED_OUT" ||
          status === "CLOSED"
        ) {
          setLive("offline");
        }
      });

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [shopId, fetchOne, refreshAll]);

  // Browsers only allow sound after a user gesture
  useEffect(() => {
    if (!soundOn) return;
    const unlock = () => unlockAudio();
    document.addEventListener("pointerdown", unlock, { once: true });
    return () => document.removeEventListener("pointerdown", unlock);
  }, [soundOn]);

  const counts = useMemo(() => {
    const result: Record<Tab, number> = { new: 0, active: 0, history: 0 };
    for (const o of orders) {
      for (const key of TABS) {
        if (TAB_STATUSES[key].includes(o.status)) result[key] += 1;
      }
    }
    return result;
  }, [orders]);

  useEffect(() => {
    if (counts.new === 0) return;
    const base = document.title;
    document.title = `(${counts.new.toLocaleString(nf)}) ${base}`;
    return () => {
      document.title = base;
    };
  }, [counts.new, nf]);

  const visible = useMemo(() => {
    const list = orders.filter((o) => TAB_STATUSES[tab].includes(o.status));
    return [...list].sort((a, b) => {
      const diff = Date.parse(a.created_at) - Date.parse(b.created_at);
      return tab === "history" ? -diff : diff;
    });
  }, [orders, tab]);

  async function updateStatus(order: ShopOrder, status: Status) {
    setBusyId(order.id);
    setError("");

    const { error: err } = await createClient().rpc("set_order_status", {
      p_id: order.id,
      p_status: status,
    });

    if (err) {
      setError(
        err.message.includes("invalid transition")
          ? s.errors.changed
          : s.errors.update,
      );
      const latest = await fetchOne(order.id);
      if (latest) setOrders((list) => upsertOrder(list, latest));
    } else {
      setOrders((list) =>
        list.map((o) => (o.id === order.id ? { ...o, status } : o)),
      );
    }
    setBusyId(null);
  }

  function onAction(order: ShopOrder, status: Status) {
    if (status === "rejected" || status === "cancelled") {
      setConfirm({ id: order.id, status });
      return;
    }
    void updateStatus(order, status);
  }

  const confirmOrder = confirm
    ? (orders.find((o) => o.id === confirm.id) ?? null)
    : null;

  async function runConfirm() {
    if (!confirm || !confirmOrder) return;
    const { status } = confirm;
    setConfirm(null);
    await updateStatus(confirmOrder, status);
  }

  function toggleSound() {
    const next = !soundOn;
    if (next) {
      unlockAudio();
      window.setTimeout(playChime, 150);
    }
    setSoundOn(next);
  }

  const liveLabel =
    live === "live" ? s.live : live === "connecting" ? s.connecting : s.offline;
  const liveDot =
    live === "live"
      ? "bg-primary"
      : live === "connecting"
        ? "bg-amber-500"
        : "bg-danger";

  const emptyTitle =
    tab === "new"
      ? s.emptyNew
      : tab === "active"
        ? s.emptyActive
        : s.emptyHistory;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold sm:text-3xl">{s.title}</h1>
          <p
            role="status"
            className="mt-1 inline-flex items-center gap-2 text-sm text-muted"
          >
            <span className={`size-2 rounded-full ${liveDot}`} aria-hidden />
            {liveLabel}
          </p>
        </div>

        <div className="flex flex-col items-end gap-1">
          <button
            type="button"
            onClick={toggleSound}
            aria-pressed={soundOn}
            title={s.soundHint}
            className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25 ${
              soundOn
                ? "border-primary bg-primary/10 text-primary"
                : "border-border bg-card text-muted hover:text-foreground"
            }`}
          >
            {soundOn ? (
              <Bell className="size-4" aria-hidden />
            ) : (
              <BellOff className="size-4" aria-hidden />
            )}
            {soundOn ? s.soundOn : s.soundOff}
          </button>
          {!soundOn && (
            <p className="max-w-56 text-right text-xs text-muted">
              {s.soundHint}
            </p>
          )}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl bg-danger/10 px-4 py-3 text-sm text-danger"
        >
          <TriangleAlert className="size-4 shrink-0" aria-hidden />
          {error}
        </div>
      )}

      <div
        role="tablist"
        className="flex gap-1 rounded-2xl border border-border bg-card p-1"
      >
        {TABS.map((key) => {
          const active = tab === key;
          return (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(key)}
              className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25 ${
                active
                  ? "bg-primary text-primary-foreground"
                  : "text-muted hover:text-foreground"
              }`}
            >
              {s.tabs[key]}
              <span
                className={`font-num min-w-5 rounded-full px-1.5 text-xs leading-5 ${
                  key === "new" && counts.new > 0 && !active
                    ? "bg-danger text-white"
                    : active
                      ? "bg-white/20"
                      : "bg-foreground/10"
                }`}
              >
                {counts[key].toLocaleString(nf)}
              </span>
            </button>
          );
        })}
      </div>

      <div role="tabpanel">
        {visible.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-14 text-center">
            <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary">
              <ClipboardList className="size-7" aria-hidden />
            </div>
            <h2 className="mt-4 text-lg font-semibold">{emptyTitle}</h2>
            {tab === "new" && (
              <p className="mx-auto mt-1 max-w-sm text-muted">
                {s.emptyNewBody}
              </p>
            )}
          </div>
        ) : (
          <ul className="grid gap-4 lg:grid-cols-2">
            {visible.map((order) => (
              <ShopOrderCard
                key={order.id}
                order={order}
                busy={busyId === order.id}
                onAction={onAction}
              />
            ))}
          </ul>
        )}

        {tab === "history" && orders.length >= 100 && (
          <p className="mt-4 text-center text-xs text-muted">{s.historyNote}</p>
        )}
      </div>

      <Modal
        open={confirm !== null}
        onClose={() => setConfirm(null)}
        title={confirm?.status === "cancelled" ? s.cancelTitle : s.rejectTitle}
        closeLabel={t.products.close}
      >
        <div className="space-y-5">
          <p className="text-muted">
            {confirm?.status === "cancelled" ? s.cancelBody : s.rejectBody}
          </p>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setConfirm(null)}
              className="rounded-xl border border-border bg-card px-4 py-2.5 text-sm font-semibold transition hover:bg-foreground/5"
            >
              {s.keep}
            </button>
            <button
              type="button"
              onClick={() => void runConfirm()}
              className="rounded-xl bg-danger px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
            >
              {confirm?.status === "cancelled"
                ? s.confirmCancel
                : s.confirmReject}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
