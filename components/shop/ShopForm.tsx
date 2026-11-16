"use client";

import { useEffect, useId, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import {
  Crosshair,
  ImagePlus,
  LoaderCircle,
  Search,
  Trash2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useLocale } from "@/components/providers/LocaleProvider";
import { Field, inputClass } from "@/components/ui/Field";
import { FormError, SubmitButton } from "@/components/auth/parts";
import type { LatLng, MapFocus } from "@/components/map/LocationPicker";
import { compressImage } from "@/lib/utils/image";
import { searchPlace } from "@/lib/utils/geocode";

const LocationPicker = dynamic(
  () => import("@/components/map/LocationPicker"),
  {
    ssr: false,
    loading: () => (
      <div className="h-80 animate-pulse rounded-2xl bg-border/50 sm:h-96" />
    ),
  },
);

export type ShopData = {
  id: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  address: string | null;
  lat: number;
  lng: number;
  radiusM: number;
  isOpen: boolean;
  isApproved: boolean;
};

const MIN_RADIUS = 200;
const MAX_RADIUS = 10000;
const DEFAULT_RADIUS = 2000;
const MAX_FILE_BYTES = 15 * 1024 * 1024;
const ACCEPTED = ["image/jpeg", "image/png", "image/webp"];

export default function ShopForm({ initial }: { initial: ShopData | null }) {
  const { t, locale } = useLocale();
  const s = t.shopForm;
  const router = useRouter();
  const descId = useId();

  const [name, setName] = useState(initial?.name ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [address, setAddress] = useState(initial?.address ?? "");
  const [isOpen, setIsOpen] = useState(initial?.isOpen ?? true);
  const [radius, setRadius] = useState(initial?.radiusM ?? DEFAULT_RADIUS);
  const [point, setPoint] = useState<LatLng | null>(
    initial ? { lat: initial.lat, lng: initial.lng } : null,
  );
  const [focus, setFocus] = useState<MapFocus | null>(null);

  const [photoUrl, setPhotoUrl] = useState<string | null>(
    initial?.imageUrl ?? null,
  );
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const preview = useMemo(
    () => (photoFile ? URL.createObjectURL(photoFile) : null),
    [photoFile],
  );
  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const [query, setQuery] = useState("");
  const [geoBusy, setGeoBusy] = useState<"search" | "locate" | null>(null);
  const [geoMsg, setGeoMsg] = useState("");

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const numberLocale = locale === "bn" ? "bn-BD" : "en-US";
  const radiusLabel = (radius / 1000).toLocaleString(numberLocale, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  const shownPhoto = preview ?? photoUrl;

  function focusOn(p: LatLng) {
    setPoint({ lat: p.lat, lng: p.lng });
    setFocus((f) => ({ lat: p.lat, lng: p.lng, nonce: (f?.nonce ?? 0) + 1 }));
  }

  function locateMe() {
    setGeoMsg("");
    if (!("geolocation" in navigator)) {
      setGeoMsg(s.locationUnsupported);
      return;
    }
    setGeoBusy("locate");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        focusOn({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setGeoBusy(null);
      },
      () => {
        setGeoMsg(s.locationDenied);
        setGeoBusy(null);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  async function runSearch() {
    const q = query.trim();
    if (!q) return;
    setGeoBusy("search");
    setGeoMsg("");
    try {
      const hit = await searchPlace(q, locale);
      if (hit) focusOn(hit);
      else setGeoMsg(s.noResults);
    } catch {
      setGeoMsg(s.noResults);
    } finally {
      setGeoBusy(null);
    }
  }

  function onPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!ACCEPTED.includes(file.type)) {
      setError(s.errors.imageType);
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setError(s.errors.imageTooBig);
      return;
    }
    setError("");
    setPhotoFile(file);
  }

  function removePhoto() {
    setPhotoFile(null);
    setPhotoUrl(null);
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setNotice("");

    if (name.trim().length < 2) {
      setError(s.errors.nameRequired);
      return;
    }
    if (!point) {
      setError(s.errors.locationRequired);
      return;
    }

    setSaving(true);
    const supabase = createClient();

    try {
      let imageUrl = photoUrl;

      if (photoFile) {
        const { data: auth } = await supabase.auth.getUser();
        if (!auth.user) throw new Error("Not signed in");

        const { blob, ext } = await compressImage(photoFile);
        const path = `${auth.user.id}/${Date.now()}.${ext}`;

        const { error: uploadError } = await supabase.storage
          .from("shop-images")
          .upload(path, blob, {
            contentType: blob.type,
            cacheControl: "31536000",
          });
        if (uploadError) {
          setError(s.errors.uploadFailed);
          return;
        }

        imageUrl = supabase.storage.from("shop-images").getPublicUrl(path)
          .data.publicUrl;
      }

      const { error: saveError } = await supabase.rpc("save_my_shop", {
        p_name: name.trim(),
        p_lat: point.lat,
        p_lng: point.lng,
        p_radius: radius,
        p_is_open: isOpen,
        p_description: description.trim() || undefined,
        p_address: address.trim() || undefined,
        p_image_url: imageUrl ?? undefined,
      });

      if (saveError) {
        setError(
          saveError.message.includes("shopkeepers only")
            ? s.errors.notAllowed
            : s.errors.saveFailed,
        );
        return;
      }

      setPhotoUrl(imageUrl);
      setPhotoFile(null);
      setNotice(initial?.isApproved ? s.saved : s.savedPending);
      router.refresh();
    } catch {
      setError(s.errors.saveFailed);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold sm:text-3xl">
          {initial ? s.title : s.createTitle}
        </h1>
        <p className="text-muted">
          {initial ? s.editSubtitle : s.createSubtitle}
        </p>
      </div>

      {initial && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm ${
            initial.isApproved
              ? "border-primary/30 bg-primary/10 text-primary"
              : "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400"
          }`}
        >
          <p className="font-semibold">
            {initial.isApproved ? s.status.approved : s.status.pending}
          </p>
          {!initial.isApproved && <p className="mt-0.5">{s.pendingHint}</p>}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        {/* Details */}
        <section className="space-y-5 rounded-2xl border border-border bg-card p-5 sm:p-6">
          <Field
            label={s.name}
            required
            maxLength={80}
            placeholder={s.namePlaceholder}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />

          <div className="space-y-1.5">
            <label htmlFor={descId} className="block text-sm font-medium">
              {s.description}
            </label>
            <textarea
              id={descId}
              rows={3}
              maxLength={300}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className={`${inputClass} resize-y`}
            />
            <p className="text-xs text-muted">{s.descriptionHint}</p>
          </div>

          <Field
            label={s.address}
            maxLength={200}
            placeholder={s.addressPlaceholder}
            value={address}
            onChange={(e) => setAddress(e.target.value)}
          />

          {/* Photo */}
          <div className="space-y-2">
            <p className="text-sm font-medium">{s.photo}</p>
            <div className="flex items-center gap-4">
              <div className="flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-dashed border-border bg-input text-muted">
                {shownPhoto ? (
                  // Plain img: the preview may be a local blob URL
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={shownPhoto}
                    alt=""
                    className="size-full object-cover"
                  />
                ) : (
                  <ImagePlus className="size-7" aria-hidden />
                )}
              </div>

              <div className="space-y-2">
                <div className="flex flex-wrap gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-sm font-medium transition hover:border-primary hover:text-primary">
                    <ImagePlus className="size-4" aria-hidden />
                    {shownPhoto ? s.changePhoto : s.choosePhoto}
                    <input
                      type="file"
                      accept={ACCEPTED.join(",")}
                      onChange={onPhoto}
                      className="sr-only"
                    />
                  </label>
                  {shownPhoto && (
                    <button
                      type="button"
                      onClick={removePhoto}
                      className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium text-danger transition hover:bg-danger/10"
                    >
                      <Trash2 className="size-4" aria-hidden />
                      {s.removePhoto}
                    </button>
                  )}
                </div>
                <p className="text-xs text-muted">{s.photoHint}</p>
              </div>
            </div>
          </div>

          {/* Open toggle */}
          <div className="flex items-center justify-between gap-4 border-t border-border pt-4">
            <span className="text-sm font-medium">{s.isOpen}</span>
            <button
              type="button"
              role="switch"
              aria-checked={isOpen}
              aria-label={s.isOpen}
              onClick={() => setIsOpen((v) => !v)}
              className={`relative h-7 w-12 shrink-0 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/25 ${
                isOpen ? "bg-primary" : "bg-border"
              }`}
            >
              <span
                className={`absolute top-0.5 size-6 rounded-full bg-white shadow transition-all ${
                  isOpen ? "left-[1.375rem]" : "left-0.5"
                }`}
              />
            </button>
          </div>
        </section>

        {/* Location and radius */}
        <section className="space-y-4 rounded-2xl border border-border bg-card p-5 sm:p-6">
          <div>
            <h2 className="text-sm font-medium">{s.location}</h2>
            <p className="text-xs text-muted">{s.locationHint}</p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="flex flex-1 gap-2">
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    void runSearch();
                  }
                }}
                placeholder={s.searchPlaceholder}
                aria-label={s.searchPlaceholder}
                className={inputClass}
              />
              <button
                type="button"
                onClick={() => void runSearch()}
                disabled={geoBusy !== null}
                aria-label={s.search}
                className="inline-flex shrink-0 items-center justify-center rounded-xl border border-border bg-card px-3.5 transition hover:border-primary hover:text-primary disabled:opacity-60"
              >
                {geoBusy === "search" ? (
                  <LoaderCircle className="size-5 animate-spin" aria-hidden />
                ) : (
                  <Search className="size-5" aria-hidden />
                )}
              </button>
            </div>

            <button
              type="button"
              onClick={locateMe}
              disabled={geoBusy !== null}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 py-2.5 text-sm font-medium transition hover:border-primary hover:text-primary disabled:opacity-60"
            >
              {geoBusy === "locate" ? (
                <LoaderCircle className="size-4 animate-spin" aria-hidden />
              ) : (
                <Crosshair className="size-4" aria-hidden />
              )}
              {s.useMyLocation}
            </button>
          </div>

          {geoMsg && <p className="text-sm text-danger">{geoMsg}</p>}

          <LocationPicker
            value={point}
            radiusM={radius}
            focus={focus}
            onChange={setPoint}
          />

          <div className="space-y-2">
            <div className="flex items-baseline justify-between gap-3">
              <label htmlFor="radius" className="text-sm font-medium">
                {s.radius}
              </label>
              <span className="text-lg font-bold text-primary">
                {radiusLabel} {s.km}
              </span>
            </div>
            <input
              id="radius"
              type="range"
              min={MIN_RADIUS}
              max={MAX_RADIUS}
              step={100}
              value={radius}
              onChange={(e) => setRadius(Number(e.target.value))}
              className="w-full accent-primary"
            />
            <p className="text-xs text-muted">{s.radiusHint}</p>
          </div>
        </section>
      </div>

      <div className="space-y-3">
        <FormError message={error} />
        {notice && (
          <p
            role="status"
            className="rounded-lg bg-primary/10 px-3 py-2 text-sm text-primary"
          >
            {notice}
          </p>
        )}
        <div className="sm:max-w-xs">
          <SubmitButton loading={saving}>{s.save}</SubmitButton>
        </div>
      </div>
    </form>
  );
}
