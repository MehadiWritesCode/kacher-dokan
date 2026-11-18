"use client";

import { useId, useState } from "react";
import Link from "next/link";
import {
  Briefcase,
  Check,
  Crosshair,
  House,
  LoaderCircle,
  MapPin,
  Plus,
  Star,
  Trash2,
} from "lucide-react";
import { useLocale } from "@/components/providers/LocaleProvider";
import { inputClass } from "@/components/ui/Field";
import { distanceM } from "@/lib/utils/geo";
import { saveLocation } from "@/lib/utils/location";
import type { SavedAddress } from "@/types";

export type LabelKey = "home" | "office" | "other";
const LABELS: LabelKey[] = ["home", "office", "other"];
const ICONS = { home: House, office: Briefcase, other: MapPin } as const;
export const MAX_ADDRESSES = 5;

type Props = {
  addresses: SavedAddress[];
  choice: string;
  onChoice: (id: string) => void;
  onDelete: (id: string) => void;
  onMakeDefault: (id: string) => void;
  busyId: string | null;
  error: string;
  shop: { lat: number; lng: number; radiusM: number } | null;
  details: string;
  onDetails: (value: string) => void;
  here: { lat: number; lng: number; label?: string } | null;
  label: LabelKey;
  onLabel: (value: LabelKey) => void;
  saveIt: boolean;
  onSaveIt: (value: boolean) => void;
};

function toKey(label: string | null): LabelKey | null {
  return LABELS.includes(label as LabelKey) ? (label as LabelKey) : null;
}

function Dot({ active }: { active: boolean }) {
  return (
    <span
      aria-hidden
      className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border-2 ${
        active
          ? "border-primary bg-primary text-primary-foreground"
          : "border-border"
      }`}
    >
      {active && <Check className="size-3" />}
    </span>
  );
}

export default function AddressSection({
  addresses,
  choice,
  onChoice,
  onDelete,
  onMakeDefault,
  busyId,
  error,
  shop,
  details,
  onDetails,
  here,
  label,
  onLabel,
  saveIt,
  onSaveIt,
}: Props) {
  const { t } = useLocale();
  const a = t.checkout.addr;
  const k = t.checkout;
  const s = t.shopForm;
  const detailsId = useId();

  const [locating, setLocating] = useState(false);
  const [geoMsg, setGeoMsg] = useState("");

  function locate() {
    setGeoMsg("");
    if (!("geolocation" in navigator)) {
      setGeoMsg(s.locationUnsupported);
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        saveLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocating(false);
      },
      (err) => {
        setGeoMsg(
          err.code === err.PERMISSION_DENIED
            ? s.locationDenied
            : s.locationFailed,
        );
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 },
    );
  }

  const newActive = choice === "new";
  const full = addresses.length >= MAX_ADDRESSES;

  return (
    <div className="space-y-3">
      <h2 className="text-base font-semibold">{a.title}</h2>

      <div role="radiogroup" aria-label={a.title} className="space-y-2">
        {addresses.map((addr) => {
          const active = choice === addr.id;
          const key = toKey(addr.label);
          const Icon = ICONS[key ?? "other"];
          const name = key ? a.labels[key] : (addr.label ?? a.labels.other);
          const out = shop
            ? distanceM(
                { lat: addr.lat, lng: addr.lng },
                { lat: shop.lat, lng: shop.lng },
              ) > shop.radiusM
            : false;

          return (
            <div
              key={addr.id}
              className={`rounded-xl border p-3 transition ${
                active ? "border-primary bg-primary/5" : "border-border"
              }`}
            >
              <div className="flex items-start gap-2">
                <button
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onChoice(addr.id)}
                  className="flex min-w-0 flex-1 items-start gap-3 rounded-lg text-left focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
                >
                  <Dot active={active} />
                  <span className="min-w-0 flex-1 space-y-0.5">
                    <span className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                      <Icon className="size-4 text-primary" aria-hidden />
                      {name}
                      {addr.is_default && (
                        <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                          {a.default}
                        </span>
                      )}
                    </span>
                    <span className="block break-words text-sm text-muted">
                      {addr.details}
                    </span>
                    {out && (
                      <span className="block text-xs font-medium text-amber-700 dark:text-amber-400">
                        {a.outOfShopRange}
                      </span>
                    )}
                  </span>
                </button>

                <div className="flex shrink-0 items-center">
                  {!addr.is_default && (
                    <button
                      type="button"
                      disabled={busyId === addr.id}
                      onClick={() => onMakeDefault(addr.id)}
                      aria-label={`${a.makeDefault}: ${name}`}
                      title={a.makeDefault}
                      className="flex size-9 items-center justify-center rounded-lg text-muted transition hover:bg-foreground/5 hover:text-primary disabled:opacity-50"
                    >
                      <Star className="size-4" aria-hidden />
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busyId === addr.id}
                    onClick={() => onDelete(addr.id)}
                    aria-label={`${a.remove}: ${name}`}
                    title={a.remove}
                    className="flex size-9 items-center justify-center rounded-lg text-muted transition hover:bg-danger/10 hover:text-danger disabled:opacity-50"
                  >
                    <Trash2 className="size-4" aria-hidden />
                  </button>
                </div>
              </div>
            </div>
          );
        })}

        <div
          className={`rounded-xl border p-3 transition ${
            newActive ? "border-primary bg-primary/5" : "border-border"
          }`}
        >
          <button
            type="button"
            role="radio"
            aria-checked={newActive}
            onClick={() => onChoice("new")}
            className="flex w-full items-start gap-3 rounded-lg text-left focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25"
          >
            <Dot active={newActive} />
            <span className="flex items-center gap-2 text-sm font-semibold">
              <Plus className="size-4 text-primary" aria-hidden />
              {a.newAddress}
            </span>
          </button>

          {newActive && (
            <div className="mt-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-background px-3 py-2 text-sm">
                <span className="flex min-w-0 items-center gap-2">
                  <MapPin
                    className="size-4 shrink-0 text-primary"
                    aria-hidden
                  />
                  <span className="truncate">
                    {here ? (here.label ?? a.locationFor) : k.noLocationTitle}
                  </span>
                </span>
                <span className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={locate}
                    disabled={locating}
                    className="inline-flex items-center gap-1.5 font-semibold text-primary hover:underline disabled:opacity-60"
                  >
                    {locating ? (
                      <LoaderCircle
                        className="size-4 animate-spin"
                        aria-hidden
                      />
                    ) : (
                      <Crosshair className="size-4" aria-hidden />
                    )}
                    {a.useMyLocation}
                  </button>
                  <Link
                    href="/explore"
                    className="font-semibold text-primary hover:underline"
                  >
                    {k.changeLocation}
                  </Link>
                </span>
              </div>
              {geoMsg && <p className="text-sm text-danger">{geoMsg}</p>}

              <div className="space-y-1.5">
                <label
                  htmlFor={detailsId}
                  className="block text-sm font-medium"
                >
                  {k.address}
                </label>
                <textarea
                  id={detailsId}
                  rows={3}
                  required
                  maxLength={300}
                  placeholder={k.addressPlaceholder}
                  value={details}
                  onChange={(e) => onDetails(e.target.value)}
                  className={`${inputClass} resize-y`}
                />
              </div>

              {full ? (
                <p className="text-xs text-muted">{a.limit}</p>
              ) : (
                <div className="space-y-3">
                  <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium">
                    <input
                      type="checkbox"
                      checked={saveIt}
                      onChange={(e) => onSaveIt(e.target.checked)}
                      className="size-4 accent-primary"
                    />
                    {a.saveThis}
                  </label>

                  {saveIt && (
                    <div
                      role="radiogroup"
                      aria-label={a.labelAs}
                      className="flex flex-wrap items-center gap-2"
                    >
                      <span className="text-xs text-muted">{a.labelAs}:</span>
                      {LABELS.map((key) => {
                        const Icon = ICONS[key];
                        return (
                          <button
                            key={key}
                            type="button"
                            role="radio"
                            aria-checked={label === key}
                            onClick={() => onLabel(key)}
                            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-medium transition ${
                              label === key
                                ? "border-primary bg-primary text-primary-foreground"
                                : "border-border hover:border-primary hover:text-primary"
                            }`}
                          >
                            <Icon className="size-3.5" aria-hidden />
                            {a.labels[key]}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
