"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MapPin, ShoppingCart, TriangleAlert } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useLocale } from "@/components/providers/LocaleProvider";
import { Field, inputClass } from "@/components/ui/Field";
import { FormError, SubmitButton } from "@/components/auth/parts";
import { useCart } from "@/hooks/useCart";
import { useCartCheck } from "@/hooks/useCartCheck";
import { useSavedLocation } from "@/hooks/useSavedLocation";
import { clearCart } from "@/lib/cart/store";
import { distanceM } from "@/lib/utils/geo";
import { formatPrice, normalizePhone } from "@/lib/utils/format";

function Block({
  tone = "warn",
  children,
}: {
  tone?: "warn" | "info";
  children: React.ReactNode;
}) {
  return (
    <div
      className={`flex items-start gap-2 rounded-xl border px-4 py-3 text-sm ${
        tone === "warn"
          ? "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400"
          : "border-border bg-card text-muted"
      }`}
    >
      <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
      <div className="min-w-0 space-y-1">{children}</div>
    </div>
  );
}

export default function CheckoutClient({
  defaultPhone,
}: {
  defaultPhone: string;
}) {
  const { t, locale } = useLocale();
  const c = t.cart;
  const k = t.checkout;
  const router = useRouter();
  const noteId = useId();
  const addressId = useId();

  const { cart, ready } = useCart();
  const check = useCartCheck(cart.shopId, cart.items);
  const saved = useSavedLocation();

  const [phone, setPhone] = useState(defaultPhone);
  const [address, setAddress] = useState("");
  const [addressTouched, setAddressTouched] = useState(false);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  if (!ready) {
    return (
      <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
        <div className="h-64 animate-pulse rounded-2xl bg-border/50" />
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <div className="mx-auto w-full max-w-xl px-4 py-12 text-center sm:px-6">
        <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary">
          <ShoppingCart className="size-7" aria-hidden />
        </div>
        <h1 className="mt-4 text-2xl font-bold">{c.empty}</h1>
        <Link
          href="/explore"
          className="mt-6 inline-flex rounded-xl bg-primary px-6 py-3 font-semibold text-primary-foreground transition hover:bg-primary-hover"
        >
          {c.browse}
        </Link>
      </div>
    );
  }

  const shop = check.shop;
  const addressValue = addressTouched ? address : (saved?.label ?? "");
  const closed = Boolean(shop && !shop.isOpen);
  const outOfRange = Boolean(
    saved &&
    shop &&
    distanceM(saved, { lat: shop.lat, lng: shop.lng }) > shop.radiusM,
  );
  const blocked =
    !saved || check.hasUnavailable || check.shopMissing || closed || outOfRange;

  function messageFor(raw: string): string {
    const m = raw.toLowerCase();
    if (m.includes("invalid phone")) return k.errors.phone;
    if (m.includes("invalid address")) return k.errors.address;
    if (m.includes("too many orders")) return k.errors.tooMany;
    if (m.includes("own shop")) return k.errors.own;
    if (m.includes("not available for this location")) return c.outOfRange;
    if (m.includes("product unavailable")) return k.errors.unavailable;
    return k.errors.failed;
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    if (blocked || !saved) return;

    const normalized = normalizePhone(phone);
    if (!normalized) {
      setError(k.errors.phone);
      return;
    }
    const fullAddress = addressValue.trim();
    if (fullAddress.length < 5) {
      setError(k.errors.address);
      return;
    }

    setSaving(true);
    const supabase = createClient();

    const { data, error: rpcError } = await supabase.rpc("place_order", {
      p_shop_id: cart.shopId as string,
      p_items: cart.items.map((i) => ({
        product_id: i.productId,
        qty: i.qty,
      })),
      p_address: fullAddress,
      p_lat: saved.lat,
      p_lng: saved.lng,
      p_phone: normalized,
      p_note: note.trim() || undefined,
    });

    if (rpcError || !data) {
      setError(messageFor(rpcError?.message ?? ""));
      setSaving(false);
      return;
    }

    if (!defaultPhone) {
      try {
        const { data: auth } = await supabase.auth.getUser();
        if (auth.user) {
          await supabase
            .from("profiles")
            .update({ phone: normalized })
            .eq("id", auth.user.id);
        }
      } catch {
        // Saving the phone to the profile is best effort
      }
    }

    clearCart();
    router.replace(`/orders/${data}?placed=1`);
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-5 px-4 py-6 sm:px-6">
      <h1 className="text-2xl font-bold sm:text-3xl">{k.title}</h1>

      <form
        onSubmit={onSubmit}
        className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start"
      >
        <div className="space-y-5">
          <section className="space-y-5 rounded-2xl border border-border bg-card p-4 sm:p-6">
            <h2 className="text-base font-semibold">{k.details}</h2>

            {saved ? (
              <div className="flex items-start gap-3 rounded-xl bg-primary/5 p-3">
                <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
                  <MapPin className="size-4" aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-muted">{k.deliveringTo}</p>
                  <p className="truncate text-sm font-semibold">
                    {saved.label ?? t.explore.yourLocation}
                  </p>
                </div>
                <Link
                  href="/explore"
                  className="shrink-0 text-sm font-semibold text-primary hover:underline"
                >
                  {k.changeLocation}
                </Link>
              </div>
            ) : (
              <Block tone="info">
                <p className="font-semibold">{k.noLocationTitle}</p>
                <p>{k.noLocationBody}</p>
                <Link
                  href="/explore"
                  className="font-semibold text-primary hover:underline"
                >
                  {c.setLocation}
                </Link>
              </Block>
            )}

            <Field
              label={k.phone}
              hint={k.phoneHint}
              required
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder={k.phonePlaceholder}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />

            <div className="space-y-1.5">
              <label htmlFor={addressId} className="block text-sm font-medium">
                {k.address}
              </label>
              <textarea
                id={addressId}
                rows={3}
                required
                maxLength={300}
                placeholder={k.addressPlaceholder}
                value={addressValue}
                onChange={(e) => {
                  setAddressTouched(true);
                  setAddress(e.target.value);
                }}
                className={`${inputClass} resize-y`}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor={noteId} className="block text-sm font-medium">
                {k.note}
              </label>
              <textarea
                id={noteId}
                rows={2}
                maxLength={300}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className={`${inputClass} resize-y`}
              />
              <p className="text-xs text-muted">{k.noteHint}</p>
            </div>
          </section>

          <section className="rounded-2xl border border-border bg-card p-4 sm:p-6">
            <h2 className="text-base font-semibold">{k.payment}</h2>
            <div className="mt-3 rounded-xl border border-primary bg-primary/5 px-4 py-3">
              <p className="font-semibold text-primary">{c.payment}</p>
              <p className="text-sm text-muted">{c.paymentNote}</p>
            </div>
          </section>
        </div>

        <aside className="space-y-4 rounded-2xl border border-border bg-card p-4 sm:p-5 lg:sticky lg:top-20">
          <h2 className="text-base font-semibold">{k.summary}</h2>
          <p className="text-sm text-muted">
            {c.from}: {shop?.name ?? cart.shopName}
          </p>

          <ul className="space-y-2 border-y border-border py-3 text-sm">
            {check.lines.map((l) => (
              <li
                key={l.item.productId}
                className={`flex justify-between gap-3 ${
                  l.available ? "" : "text-muted line-through"
                }`}
              >
                <span className="min-w-0 truncate">
                  {l.name} ×{" "}
                  {l.item.qty.toLocaleString(
                    locale === "bn" ? "bn-BD" : "en-US",
                  )}
                </span>
                <span className="font-num shrink-0">
                  {formatPrice(l.price * l.item.qty, locale)}
                </span>
              </li>
            ))}
          </ul>

          <div className="flex items-baseline justify-between gap-3">
            <span className="font-semibold">{c.subtotal}</span>
            <span className="font-num text-2xl font-bold text-primary">
              {formatPrice(check.total, locale)}
            </span>
          </div>

          <div className="space-y-2">
            {check.shopMissing && <Block>{c.shopGone}</Block>}
            {closed && <Block>{c.shopClosed}</Block>}
            {outOfRange && <Block>{c.outOfRange}</Block>}
            {check.hasUnavailable && !check.shopMissing && (
              <Block>
                <p>{k.errors.unavailable}</p>
                <Link href="/cart" className="font-semibold underline">
                  {k.backToCart}
                </Link>
              </Block>
            )}
          </div>

          <FormError message={error} />
          <SubmitButton loading={saving} disabled={blocked}>
            {k.place}
          </SubmitButton>
          <Link
            href="/cart"
            className="block text-center text-sm font-medium text-muted transition hover:text-primary"
          >
            {k.backToCart}
          </Link>
        </aside>
      </form>
    </div>
  );
}
