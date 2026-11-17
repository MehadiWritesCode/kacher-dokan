"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import {
  LoaderCircle,
  MapPin,
  SearchX,
  Store,
  TriangleAlert,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useLocale } from "@/components/providers/LocaleProvider";
import ShopCard from "@/components/shop/ShopCard";
import { useSavedLocation } from "@/hooks/useSavedLocation";
import { saveLocation } from "@/lib/utils/location";
import type { LatLng, MapFocus } from "@/lib/utils/geo";
import type { NearbyShop } from "@/types";

const ShopMap = dynamic(() => import("@/components/map/ShopMap"), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse bg-border/50" />,
});

type Result = { key: string; shops: NearbyShop[]; failed: boolean };

export default function ExploreClient() {
  const { t, locale } = useLocale();
  const e = t.explore;
  const s = t.shopForm;

  const saved = useSavedLocation();
  const [focus, setFocus] = useState<MapFocus | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [openOnly, setOpenOnly] = useState(false);
  const [locating, setLocating] = useState(false);
  const [notice, setNotice] = useState("");

  const lat = saved?.lat;
  const lng = saved?.lng;
  const key =
    lat !== undefined && lng !== undefined
      ? `${lat.toFixed(5)},${lng.toFixed(5)}#${attempt}`
      : null;

  useEffect(() => {
    if (lat === undefined || lng === undefined || !key) return;
    let cancelled = false;

    createClient()
      .rpc("nearby_shops", { user_lat: lat, user_lng: lng })
      .then(
        ({ data, error }) => {
          if (cancelled) return;
          setResult({
            key,
            shops: error ? [] : (data ?? []),
            failed: Boolean(error),
          });
        },
        () => {
          if (!cancelled) setResult({ key, shops: [], failed: true });
        },
      );

    return () => {
      cancelled = true;
    };
  }, [lat, lng, key]);

  const current = result && result.key === key ? result : null;
  const loading = key !== null && current === null;
  const failed = current?.failed ?? false;

  const shops = useMemo(() => current?.shops ?? [], [current]);
  const visible = useMemo(
    () => (openOnly ? shops.filter((x) => x.is_open) : shops),
    [shops, openOnly],
  );
  const activeId = visible.some((x) => x.id === selectedId) ? selectedId : null;

  const user = useMemo(
    () => (saved ? { lat: saved.lat, lng: saved.lng } : null),
    [saved],
  );

  function pick(point: LatLng, opts?: { label?: string; fly?: boolean }) {
    setNotice("");
    setSelectedId(null);
    saveLocation({ lat: point.lat, lng: point.lng, label: opts?.label });
    if (opts?.fly) {
      setFocus((f) => ({ ...point, zoom: 14, nonce: (f?.nonce ?? 0) + 1 }));
    }
  }

  function locate() {
    setNotice("");
    if (!("geolocation" in navigator)) {
      setNotice(s.locationUnsupported);
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        pick(
          { lat: pos.coords.latitude, lng: pos.coords.longitude },
          { fly: true },
        );
        setLocating(false);
      },
      (err) => {
        setNotice(
          err.code === err.PERMISSION_DENIED
            ? s.locationDenied
            : s.locationFailed,
        );
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 },
    );
  }

  function selectFromMap(id: string | null) {
    setSelectedId(id);
    if (id && window.matchMedia("(min-width: 1024px)").matches) {
      document
        .getElementById(`shop-card-${id}`)
        ?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }

  const nf = locale === "bn" ? "bn-BD" : "en-US";
  const countLabel =
    shops.length === 1
      ? e.foundOne
      : e.found.replace("{n}", shops.length.toLocaleString(nf));
  const heading =
    !saved || failed
      ? e.title
      : loading
        ? s.searching
        : shops.length === 0
          ? e.title
          : countLabel;

  const locateButton = (
    <button
      type="button"
      onClick={locate}
      disabled={locating}
      className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 font-semibold text-primary-foreground transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30 disabled:opacity-60"
    >
      {locating ? (
        <LoaderCircle className="size-4 animate-spin" aria-hidden />
      ) : (
        <MapPin className="size-4" aria-hidden />
      )}
      {e.useMyLocation}
    </button>
  );

  let body: React.ReactNode;
  if (!saved) {
    body = (
      <div className="flex flex-col items-center gap-3 px-6 py-10 text-center">
        <div className="flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary">
          <MapPin className="size-7" aria-hidden />
        </div>
        <h2 className="text-lg font-semibold">{e.chooseTitle}</h2>
        <p className="text-sm text-muted">{e.chooseBody}</p>
        {locateButton}
        <p className="text-xs text-muted">{s.tapToPlace}</p>
      </div>
    );
  } else if (loading) {
    body = (
      <ul className="space-y-3 p-4" aria-hidden>
        {[0, 1, 2].map((i) => (
          <li
            key={i}
            className="h-[6.25rem] animate-pulse rounded-2xl bg-border/50"
          />
        ))}
      </ul>
    );
  } else if (failed) {
    body = (
      <div className="flex flex-col items-center gap-3 px-6 py-10 text-center">
        <TriangleAlert className="size-8 text-danger" aria-hidden />
        <p className="text-sm text-muted">{e.loadFailed}</p>
        <button
          type="button"
          onClick={() => setAttempt((n) => n + 1)}
          className="rounded-xl border border-border bg-card px-4 py-2 text-sm font-semibold transition hover:border-primary hover:text-primary"
        >
          {e.retry}
        </button>
      </div>
    );
  } else if (shops.length === 0) {
    body = (
      <div className="flex flex-col items-center gap-3 px-6 py-10 text-center">
        <div className="flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Store className="size-7" aria-hidden />
        </div>
        <h2 className="text-lg font-semibold">{e.emptyTitle}</h2>
        <p className="text-sm text-muted">{e.emptyBody}</p>
      </div>
    );
  } else if (visible.length === 0) {
    body = (
      <div className="flex flex-col items-center gap-2 px-6 py-10 text-center text-muted">
        <SearchX className="size-8" aria-hidden />
        <p className="text-sm">{e.noneOpen}</p>
      </div>
    );
  } else {
    body = (
      <ul className="space-y-3 p-4">
        {visible.map((shop) => (
          <ShopCard
            key={shop.id}
            shop={shop}
            selected={shop.id === activeId}
            onSelect={setSelectedId}
          />
        ))}
      </ul>
    );
  }

  return (
    <div className="flex flex-col lg:grid lg:h-[calc(100dvh-4rem)] lg:grid-cols-[26rem_minmax(0,1fr)]">
      <div className="relative h-[58dvh] min-h-[22rem] lg:order-2 lg:h-full lg:min-h-0">
        <ShopMap
          user={user}
          shops={visible}
          selectedId={activeId}
          focus={focus}
          locating={locating}
          notice={notice}
          onDismissNotice={() => setNotice("")}
          onSelect={selectFromMap}
          onPick={pick}
          onLocate={locate}
        />
      </div>

      <section
        aria-live="polite"
        className="lg:order-1 lg:min-h-0 lg:overflow-y-auto lg:border-r lg:border-border"
      >
        <div className="border-b border-border bg-background px-4 py-3 lg:sticky lg:top-0 lg:z-10">
          <h1 className="text-lg font-bold">{heading}</h1>
          {saved && (
            <p className="mt-0.5 flex items-center gap-1.5 text-sm text-muted">
              <MapPin className="size-3.5 shrink-0" aria-hidden />
              <span className="truncate">
                {e.deliveringTo}: {saved.label ?? e.yourLocation}
              </span>
            </p>
          )}
          {shops.length > 0 && (
            <div role="group" className="mt-3 flex gap-2">
              {[
                { value: false, label: e.all },
                { value: true, label: e.openNow },
              ].map((chip) => (
                <button
                  key={String(chip.value)}
                  type="button"
                  aria-pressed={openOnly === chip.value}
                  onClick={() => setOpenOnly(chip.value)}
                  className={`rounded-full border px-4 py-1 text-sm font-medium transition ${
                    openOnly === chip.value
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card hover:border-primary hover:text-primary"
                  }`}
                >
                  {chip.label}
                </button>
              ))}
            </div>
          )}
        </div>
        {body}
      </section>
    </div>
  );
}
