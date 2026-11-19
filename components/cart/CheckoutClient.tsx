"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShoppingCart, TriangleAlert } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useLocale } from "@/components/providers/LocaleProvider";
import { Field, inputClass } from "@/components/ui/Field";
import { FormError, SubmitButton } from "@/components/auth/parts";
import AddressSection, {
  type LabelKey,
} from "@/components/cart/AddressSection";
import { useCart } from "@/hooks/useCart";
import { useCartCheck } from "@/hooks/useCartCheck";
import { useSavedLocation } from "@/hooks/useSavedLocation";
import { clearCart } from "@/lib/cart/store";
import { distanceM } from "@/lib/utils/geo";
import { formatPrice, normalizePhone } from "@/lib/utils/format";
import type { SavedAddress } from "@/types";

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

type Props = {
  defaultPhone: string;
  initialAddresses: SavedAddress[];
};

export default function CheckoutClient({
  defaultPhone,
  initialAddresses,
}: Props) {
  const { t, locale } = useLocale();
  const c = t.cart;
  const k = t.checkout;
  const router = useRouter();
  const noteId = useId();

  const { cart, ready } = useCart();
  const check = useCartCheck(cart.shopId, cart.items);
  const saved = useSavedLocation();

  const [addresses, setAddresses] = useState<SavedAddress[]>(initialAddresses);
  const [choice, setChoice] = useState<string>(
    () =>
      (initialAddresses.find((a) => a.is_default) ?? initialAddresses[0])?.id ??
      "new",
  );
  const [newDetails, setNewDetails] = useState("");
  const [detailsTouched, setDetailsTouched] = useState(false);
  const [saveIt, setSaveIt] = useState(true);
  const [label, setLabel] = useState<LabelKey>("home");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [addrError, setAddrError] = useState("");

  const [phone, setPhone] = useState(defaultPhone);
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
  const selected = addresses.find((a) => a.id === choice) ?? null;
  const point = selected
    ? { lat: selected.lat, lng: selected.lng }
    : saved
      ? { lat: saved.lat, lng: saved.lng }
      : null;
  const details = selected
    ? selected.details
    : detailsTouched
      ? newDetails
      : (saved?.label ?? "");

  const closed = Boolean(shop && !shop.isOpen);
  const outOfRange = Boolean(
    point &&
    shop &&
    distanceM(point, { lat: shop.lat, lng: shop.lng }) > shop.radiusM,
  );
  const blocked =
    !point ||
    check.hasUnavailable ||
    check.hasOverStock ||
    check.shopMissing ||
    closed ||
    outOfRange;

  function messageFor(raw: string): string {
    const m = raw.toLowerCase();
    if (m.includes("invalid phone")) return k.errors.phone;
    if (m.includes("invalid address")) return k.errors.address;
    if (m.includes("too many orders")) return k.errors.tooMany;
    if (m.includes("own shop")) return k.errors.own;
    if (m.includes("not available for this location")) {
      return k.addr.outOfShopRange;
    }
    if (m.includes("insufficient stock")) return k.errors.stock;
    if (m.includes("shop is closed")) return c.shopClosed;
    if (m.includes("product unavailable")) return k.errors.unavailable;
    return k.errors.failed;
  }

  async function removeAddress(id: string) {
    setBusyId(id);
    setAddrError("");
    const { error: err } = await createClient().rpc("delete_my_address", {
      p_id: id,
    });
    setBusyId(null);
    if (err) {
      setAddrError(k.addr.deleteFailed);
      return;
    }

    const removed = addresses.find((a) => a.id === id);
    let rest = addresses.filter((a) => a.id !== id);
    // The server promotes the newest remaining address when the default is deleted
    if (removed?.is_default && rest.length > 0) {
      rest = rest.map((a, i) => (i === 0 ? { ...a, is_default: true } : a));
    }
    setAddresses(rest);
    if (choice === id) {
      setChoice(rest.find((a) => a.is_default)?.id ?? rest[0]?.id ?? "new");
    }
  }

  async function makeDefault(id: string) {
    setBusyId(id);
    setAddrError("");
    const { error: err } = await createClient().rpc("set_default_address", {
      p_id: id,
    });
    setBusyId(null);
    if (err) {
      setAddrError(k.addr.defaultFailed);
      return;
    }
    setAddresses((list) =>
      [...list]
        .map((a) => ({ ...a, is_default: a.id === id }))
        .sort((x, y) => Number(y.is_default) - Number(x.is_default)),
    );
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    if (blocked || !point) return;

    const normalized = normalizePhone(phone);
    if (!normalized) {
      setError(k.errors.phone);
      return;
    }
    const fullAddress = details.trim();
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
      p_lat: point.lat,
      p_lng: point.lng,
      p_phone: normalized,
      p_note: note.trim() || undefined,
    });

    if (rpcError || !data) {
      setError(messageFor(rpcError?.message ?? ""));
      setSaving(false);
      return;
    }

    // Best effort: the order is already placed, so failures here are ignored
    try {
      if (!selected && saveIt) {
        await supabase.rpc("save_my_address", {
          p_label: label,
          p_details: fullAddress,
          p_lat: point.lat,
          p_lng: point.lng,
          p_default: addresses.length === 0,
        });
      }
      if (!defaultPhone) {
        const { data: auth } = await supabase.auth.getUser();
        if (auth.user) {
          await supabase
            .from("profiles")
            .update({ phone: normalized })
            .eq("id", auth.user.id);
        }
      }
    } catch {
      // Ignore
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
            <AddressSection
              addresses={addresses}
              choice={selected ? selected.id : "new"}
              onChoice={setChoice}
              onDelete={(id) => void removeAddress(id)}
              onMakeDefault={(id) => void makeDefault(id)}
              busyId={busyId}
              error={addrError}
              shop={
                shop
                  ? { lat: shop.lat, lng: shop.lng, radiusM: shop.radiusM }
                  : null
              }
              details={details}
              onDetails={(v) => {
                setDetailsTouched(true);
                setNewDetails(v);
              }}
              here={saved}
              label={label}
              onLabel={setLabel}
              saveIt={saveIt}
              onSaveIt={setSaveIt}
            />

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
            {!point && <Block tone="info">{k.noLocationBody}</Block>}
            {check.shopMissing && <Block>{c.shopGone}</Block>}
            {closed && <Block>{c.shopClosed}</Block>}
            {check.hasOverStock && (
              <Block>
                <p>{c.overStock}</p>
                <Link href="/cart" className="font-semibold underline">
                  {k.backToCart}
                </Link>
              </Block>
            )}
            {outOfRange && <Block>{k.addr.outOfShopRange}</Block>}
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
