"use client";

import { useCallback, useEffect, useId, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import {
  CircleCheck,
  ImagePlus,
  MapPin,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useLocale } from "@/components/providers/LocaleProvider";
import { Field, inputClass } from "@/components/ui/Field";
import { FormError, SubmitButton } from "@/components/auth/parts";
import RadiusSlider from "@/components/shop/RadiusSlider";
import type { LatLng } from "@/components/map/LocationPicker";
import { compressImage } from "@/lib/utils/image";
import HoursEditor from "@/components/shop/HoursEditor";
import {
  toDayStates,
  toPayload,
  type DayState,
  type HourRow,
} from "@/lib/utils/hours";

const LocationPicker = dynamic(
  () => import("@/components/map/LocationPicker"),
  {
    ssr: false,
    loading: () => (
      <div className="h-[68dvh] min-h-[24rem] animate-pulse bg-border/50 sm:h-[30rem] sm:min-h-0 sm:rounded-2xl" />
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
  reviewNote: string | null;
  hoursEnabled: boolean;
  hours: HourRow[];
  isOpenNow: boolean;
};

const DEFAULT_RADIUS = 2000;
const PRESETS = [1000, 2000, 3000, 5000];
const MAX_FILE_BYTES = 15 * 1024 * 1024;
const ACCEPTED = ["image/jpeg", "image/png", "image/webp"];

function SectionCard({
  step,
  title,
  hint,
  children,
}: {
  step: string;
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="-mx-4 border-y border-border bg-card px-4 py-5 sm:mx-0 sm:rounded-2xl sm:border sm:p-6 sm:shadow-sm">
      <header className="mb-5 flex items-start gap-3">
        <span className="font-num flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
          {step}
        </span>
        <div className="min-w-0">
          <h2 className="text-base font-semibold leading-8">{title}</h2>
          {hint && <p className="text-sm text-muted">{hint}</p>}
        </div>
      </header>
      {children}
    </section>
  );
}

export default function ShopForm({ initial }: { initial: ShopData | null }) {
  const { t, locale } = useLocale();
  const s = t.shopForm;
  const router = useRouter();
  const descId = useId();

  const [name, setName] = useState(initial?.name ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [address, setAddress] = useState(initial?.address ?? "");
  const [isOpen, setIsOpen] = useState(initial?.isOpen ?? true);
  const [hoursEnabled, setHoursEnabled] = useState(
    initial?.hoursEnabled ?? false,
  );
  const [days, setDays] = useState<DayState[]>(() =>
    toDayStates(initial?.hours ?? []),
  );
  const [radius, setRadius] = useState(initial?.radiusM ?? DEFAULT_RADIUS);
  const [point, setPoint] = useState<LatLng | null>(
    initial ? { lat: initial.lat, lng: initial.lng } : null,
  );
  const [placeLabel, setPlaceLabel] = useState<string | null>(null);

  const [photoUrl, setPhotoUrl] = useState<string | null>(
    initial?.imageUrl ?? null,
  );
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const preview = useMemo(
    () => (photoFile ? URL.createObjectURL(photoFile) : null),
    [photoFile],
  );
  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const shownPhoto = preview ?? photoUrl;
  const numberLocale = locale === "bn" ? "bn-BD" : "en-US";
  const step = (n: number) => n.toLocaleString(numberLocale);

  const handlePoint = useCallback((p: LatLng, label?: string) => {
    setPoint(p);
    setPlaceLabel(label ?? null);
  }, []);

  function acceptFile(file: File | undefined) {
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

  function onPhotoInput(e: React.ChangeEvent<HTMLInputElement>) {
    acceptFile(e.target.files?.[0]);
    e.target.value = "";
  }

  function onDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    acceptFile(e.dataTransfer.files?.[0]);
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
    const hoursPayload = toPayload(days);
    if (hoursEnabled && hoursPayload.length === 0) {
      setError(t.hours.errors.noDays);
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
        p_hours_enabled: hoursEnabled,
        p_hours: hoursPayload,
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
    <form onSubmit={onSubmit} className="space-y-4 sm:space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold sm:text-3xl">
          {initial ? s.title : s.createTitle}
        </h1>
        <p className="text-muted">
          {initial ? s.editSubtitle : s.createSubtitle}
        </p>
      </div>

      {initial &&
        (() => {
          const rejected = !initial.isApproved && Boolean(initial.reviewNote);
          const tone = initial.isApproved
            ? "border-primary/30 bg-primary/10 text-primary"
            : rejected
              ? "border-danger/30 bg-danger/10 text-danger"
              : "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400";
          return (
            <div
              className={`-mx-4 flex items-start gap-3 rounded-none border-x-0 border-y px-4 py-3 text-sm sm:mx-0 sm:rounded-xl sm:border-x ${tone}`}
            >
              {initial.isApproved ? (
                <CircleCheck className="mt-0.5 size-5 shrink-0" aria-hidden />
              ) : (
                <TriangleAlert className="mt-0.5 size-5 shrink-0" aria-hidden />
              )}
              <div>
                <p className="font-semibold">
                  {initial.isApproved
                    ? s.status.approved
                    : rejected
                      ? s.rejectedTitle
                      : s.status.pending}
                </p>
                {rejected ? (
                  <p className="mt-0.5">
                    {s.rejectedHint.replace("{note}", initial.reviewNote ?? "")}
                  </p>
                ) : (
                  !initial.isApproved && (
                    <p className="mt-0.5">{s.pendingHint}</p>
                  )
                )}
              </div>
            </div>
          );
        })()}

      <div className="grid gap-3 sm:gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
        {/* Left column */}
        <div className="space-y-3 sm:space-y-6">
          <SectionCard step={step(1)} title={s.sections.details}>
            <div className="space-y-5">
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
                <div className="flex justify-between gap-3 text-xs text-muted">
                  <span>{s.descriptionHint}</span>
                  <span className="font-num tabular-nums">
                    {step(description.length)}/{step(300)}
                  </span>
                </div>
              </div>

              <Field
                label={s.address}
                maxLength={200}
                placeholder={s.addressPlaceholder}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />

              <div className="space-y-2">
                <p className="text-sm font-medium">{s.photo}</p>
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOver(true);
                  }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={onDrop}
                  className={`overflow-hidden rounded-2xl border-2 border-dashed transition ${
                    dragOver
                      ? "border-primary bg-primary/5"
                      : "border-border bg-input"
                  }`}
                >
                  {shownPhoto ? (
                    <div className="relative aspect-video">
                      {/* Plain img: the preview may be a local blob URL */}
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={shownPhoto}
                        alt=""
                        className="size-full object-cover"
                      />
                      <div className="absolute inset-x-0 bottom-0 flex flex-wrap gap-2 bg-gradient-to-t from-black/70 to-transparent p-3 pt-10">
                        <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-white/90 px-3 py-2 text-sm font-medium text-black transition hover:bg-white focus-within:ring-4 focus-within:ring-white/40">
                          <ImagePlus className="size-4" aria-hidden />
                          {s.changePhoto}
                          <input
                            type="file"
                            accept={ACCEPTED.join(",")}
                            onChange={onPhotoInput}
                            className="sr-only"
                          />
                        </label>
                        <button
                          type="button"
                          onClick={removePhoto}
                          className="inline-flex items-center gap-2 rounded-lg bg-white/90 px-3 py-2 text-sm font-medium text-red-600 transition hover:bg-white"
                        >
                          <Trash2 className="size-4" aria-hidden />
                          {s.removePhoto}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <label className="flex aspect-video cursor-pointer flex-col items-center justify-center gap-2 p-4 text-center text-muted transition hover:text-primary focus-within:ring-4 focus-within:ring-primary/20">
                      <ImagePlus className="size-8" aria-hidden />
                      <span className="text-sm font-medium">{s.dropPhoto}</span>
                      <span className="text-xs">{s.photoHint}</span>
                      <input
                        type="file"
                        accept={ACCEPTED.join(",")}
                        onChange={onPhotoInput}
                        className="sr-only"
                      />
                    </label>
                  )}
                </div>
              </div>
            </div>
          </SectionCard>
        </div>

        {/* Right column */}
        <div className="space-y-3 sm:space-y-6">
          <SectionCard
            step={step(2)}
            title={s.sections.location}
            hint={s.locationHint}
          >
            <div className="space-y-4">
              <div className="-mx-4 sm:mx-0">
                <LocationPicker
                  value={point}
                  radiusM={radius}
                  onChange={handlePoint}
                  onRadiusChange={setRadius}
                />
              </div>

              {point ? (
                <div className="flex items-start gap-3 rounded-xl bg-primary/5 p-3">
                  <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
                    <MapPin className="size-4" aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">
                      {placeLabel ?? s.pinnedLocation}
                    </p>
                    <p className="text-xs tabular-nums text-muted">
                      {s.coordinates}: {point.lat.toFixed(5)},{" "}
                      {point.lng.toFixed(5)}
                    </p>
                  </div>
                  {placeLabel && address.trim() !== placeLabel && (
                    <button
                      type="button"
                      onClick={() => setAddress(placeLabel.slice(0, 200))}
                      className="shrink-0 rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs font-medium transition hover:border-primary hover:text-primary"
                    >
                      {s.useAsAddress}
                    </button>
                  )}
                </div>
              ) : (
                <div className="flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2.5 text-sm text-amber-700 dark:text-amber-400">
                  <TriangleAlert className="size-4 shrink-0" aria-hidden />
                  {s.pickLocationHint}
                </div>
              )}
            </div>
          </SectionCard>

          <SectionCard
            step={step(3)}
            title={s.sections.delivery}
            hint={s.radiusHint}
          >
            <div className="space-y-6">
              <RadiusSlider
                value={radius}
                onChange={setRadius}
                presets={PRESETS}
              />

              <div className="flex items-center justify-between gap-4 border-t border-border pt-5">
                <div className="min-w-0">
                  <p className="text-sm font-medium">{s.isOpen}</p>
                  <p className="text-xs text-muted">{s.openHint}</p>
                </div>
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
            </div>
          </SectionCard>
          <SectionCard step={step(4)} title={t.hours.title} hint={t.hours.hint}>
            <HoursEditor
              enabled={hoursEnabled}
              onEnabled={setHoursEnabled}
              days={days}
              onChange={setDays}
            />
          </SectionCard>
        </div>
      </div>

      {/* Save bar */}
      <div className="sticky bottom-0 z-30 -mx-4 border-t border-border bg-background/90 px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 backdrop-blur sm:mx-0 sm:rounded-2xl sm:border sm:px-5 sm:pb-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 flex-1 space-y-2 empty:hidden">
            <FormError message={error} />
            {notice && (
              <p
                role="status"
                className="flex items-center gap-2 rounded-lg bg-primary/10 px-3 py-2 text-sm text-primary"
              >
                <CircleCheck className="size-4 shrink-0" aria-hidden />
                {notice}
              </p>
            )}
          </div>
          <div className="sm:w-56">
            <SubmitButton loading={saving}>{s.save}</SubmitButton>
          </div>
        </div>
      </div>
    </form>
  );
}
