"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, Store, TriangleAlert } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useLocale } from "@/components/providers/LocaleProvider";
import Modal from "@/components/ui/Modal";
import { inputClass } from "@/components/ui/Field";
import AdminShopCard from "@/components/admin/AdminShopCard";
import type { AdminShop } from "@/types";

type Tab = "pending" | "approved" | "rejected";
const TABS: Tab[] = ["pending", "approved", "rejected"];

function tabOf(shop: AdminShop): Tab {
  if (shop.is_approved) return "approved";
  return shop.review_note ? "rejected" : "pending";
}

export default function AdminShopsBoard({
  initialShops,
}: {
  initialShops: AdminShop[];
}) {
  const { t, locale } = useLocale();
  const a = t.adminShops;
  const router = useRouter();
  const nf = locale === "bn" ? "bn-BD" : "en-US";

  const [shops, setShops] = useState<AdminShop[]>(initialShops);
  const [tab, setTab] = useState<Tab>(() =>
    initialShops.some((s) => tabOf(s) === "pending") ? "pending" : "approved",
  );
  const [query, setQuery] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const [rejecting, setRejecting] = useState<AdminShop | null>(null);
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState("");

  const counts = useMemo(() => {
    const result: Record<Tab, number> = {
      pending: 0,
      approved: 0,
      rejected: 0,
    };
    for (const s of shops) result[tabOf(s)] += 1;
    return result;
  }, [shops]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return shops
      .filter((s) => tabOf(s) === tab)
      .filter(
        (s) =>
          !q ||
          s.name.toLowerCase().includes(q) ||
          (s.owner_name ?? "").toLowerCase().includes(q),
      );
  }, [shops, tab, query]);

  async function review(shop: AdminShop, approved: boolean, note?: string) {
    setBusyId(shop.id);
    setError("");

    const { error: err } = await createClient().rpc("set_shop_review", {
      p_id: shop.id,
      p_approved: approved,
      p_note: note,
    });

    if (err) {
      setError(
        err.message.includes("note required") ? a.errors.note : a.errors.update,
      );
      setBusyId(null);
      return false;
    }

    setShops((list) =>
      list.map((s) =>
        s.id === shop.id
          ? {
              ...s,
              is_approved: approved,
              review_note: approved ? null : (note?.trim() ?? null),
              reviewed_at: new Date().toISOString(),
            }
          : s,
      ),
    );
    setBusyId(null);
    router.refresh();
    return true;
  }

  function openReject(shop: AdminShop) {
    setReason("");
    setReasonError("");
    setRejecting(shop);
  }

  async function confirmReject() {
    if (!rejecting) return;
    if (reason.trim().length < 3) {
      setReasonError(a.errors.note);
      return;
    }
    const ok = await review(rejecting, false, reason);
    if (ok) setRejecting(null);
  }

  const suspending = rejecting?.is_approved ?? false;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold sm:text-3xl">{a.title}</h1>
        <p className="text-muted">{a.subtitle}</p>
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
              {a.tabs[key]}
              <span
                className={`font-num min-w-5 rounded-full px-1.5 text-xs leading-5 ${
                  key === "pending" && counts.pending > 0 && !active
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

      <div className="relative sm:max-w-sm">
        <Search
          className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-muted"
          aria-hidden
        />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={a.searchPlaceholder}
          aria-label={a.searchPlaceholder}
          className={`${inputClass} pl-11`}
        />
      </div>

      <div role="tabpanel">
        {visible.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-14 text-center">
            <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Store className="size-7" aria-hidden />
            </div>
            <h2 className="mt-4 text-lg font-semibold">
              {query ? a.noMatch : a.empty[tab]}
            </h2>
          </div>
        ) : (
          <ul className="grid gap-4 lg:grid-cols-2">
            {visible.map((shop) => (
              <AdminShopCard
                key={shop.id}
                shop={shop}
                mode={tab}
                busy={busyId === shop.id}
                onApprove={(s) => void review(s, true)}
                onReject={openReject}
              />
            ))}
          </ul>
        )}
      </div>

      <Modal
        open={rejecting !== null}
        onClose={() => setRejecting(null)}
        title={suspending ? a.suspendTitle : a.rejectTitle}
        closeLabel={t.products.close}
      >
        <div className="space-y-4">
          <p className="text-muted">
            {suspending ? a.suspendBody : a.rejectBody}
          </p>

          <div className="flex flex-wrap gap-2">
            {a.reasons.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => {
                  setReason(r);
                  setReasonError("");
                }}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                  reason === r
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border hover:border-primary hover:text-primary"
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="review-reason"
              className="block text-sm font-medium"
            >
              {a.reasonLabel}
            </label>
            <textarea
              id="review-reason"
              rows={3}
              maxLength={300}
              value={reason}
              placeholder={a.reasonPlaceholder}
              onChange={(e) => {
                setReason(e.target.value);
                setReasonError("");
              }}
              className={`${inputClass} resize-y`}
            />
            {reasonError && (
              <p role="alert" className="text-sm text-danger">
                {reasonError}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setRejecting(null)}
              className="rounded-xl border border-border bg-card px-4 py-2.5 text-sm font-semibold transition hover:bg-foreground/5"
            >
              {a.cancel}
            </button>
            <button
              type="button"
              onClick={() => void confirmReject()}
              disabled={busyId !== null}
              className="rounded-xl bg-danger px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-60"
            >
              {suspending ? a.confirmSuspend : a.confirmReject}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
