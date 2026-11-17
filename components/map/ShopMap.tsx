"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Circle,
  MapContainer,
  Marker,
  Popup,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Crosshair, LoaderCircle, Minus, Plus } from "lucide-react";
import { useLocale } from "@/components/providers/LocaleProvider";
import PlaceSearch from "@/components/map/PlaceSearch";
import { formatDistance } from "@/lib/utils/format";
import type { LatLng, MapFocus } from "@/lib/utils/geo";
import type { PlaceSuggestion } from "@/lib/utils/geocode";
import type { NearbyShop } from "@/types";

type Props = {
  user: LatLng | null;
  shops: NearbyShop[];
  selectedId: string | null;
  focus: MapFocus | null;
  locating: boolean;
  notice: string;
  onDismissNotice: () => void;
  onSelect: (id: string | null) => void;
  onPick: (point: LatLng, opts?: { label?: string; fly?: boolean }) => void;
  onLocate: () => void;
};

const DHAKA: LatLng = { lat: 23.8103, lng: 90.4125 };
const MIN_ZOOM = 5;
const MAX_ZOOM = 19;

const iconCache = new Map<string, L.DivIcon>();

function shopIcon(open: boolean, selected: boolean) {
  const key = `${open}-${selected}`;
  let icon = iconCache.get(key);
  if (!icon) {
    const size = selected ? 42 : 34;
    const dot = selected ? 14 : 10;
    const color = open ? "#15803d" : "#6b7280";
    icon = L.divIcon({
      className: "",
      html: `<div style="position:relative;width:${size}px;height:${size}px;border-radius:50% 50% 50% 0;background:${color};border:3px solid #fff;box-shadow:0 3px 8px rgba(0,0,0,.45);transform:rotate(-45deg)"><div style="position:absolute;inset:0;margin:auto;width:${dot}px;height:${dot}px;border-radius:9999px;background:#fff"></div></div>`,
      iconSize: [size, size],
      iconAnchor: [size / 2, Math.round(size * 1.2)],
      popupAnchor: [0, -Math.round(size * 1.2)],
    });
    iconCache.set(key, icon);
  }
  return icon;
}

const userIcon = L.divIcon({
  className: "",
  html: `<div style="width:22px;height:22px;border-radius:9999px;background:#2563eb;border:3px solid #fff;box-shadow:0 0 0 6px rgba(37,99,235,.25),0 2px 6px rgba(0,0,0,.4)"></div>`,
  iconSize: [22, 22],
  iconAnchor: [11, 11],
});

function MapSync({
  onReady,
  onZoom,
}: {
  onReady: (map: L.Map) => void;
  onZoom: (zoom: number) => void;
}) {
  const map = useMap();
  useEffect(() => {
    onReady(map);
    onZoom(map.getZoom());
  }, [map, onReady, onZoom]);
  useMapEvents({ zoomend: () => onZoom(map.getZoom()) });
  return null;
}

function ClickCatcher({ onPick }: { onPick: (point: LatLng) => void }) {
  const closedAt = useRef(0);
  useMapEvents({
    popupclose: () => {
      closedAt.current = Date.now();
    },
    click: (ev) => {
      // A click that just closed a popup should not move the pin
      if (Date.now() - closedAt.current < 150) return;
      onPick({ lat: ev.latlng.lat, lng: ev.latlng.lng });
    },
  });
  return null;
}

const groupBtn =
  "flex size-11 items-center justify-center text-foreground transition hover:bg-foreground/5 disabled:opacity-40";
const soloBtn =
  "flex size-11 items-center justify-center rounded-xl border border-border bg-card text-foreground shadow-lg transition hover:border-primary hover:text-primary disabled:opacity-60";

export default function ShopMap({
  user,
  shops,
  selectedId,
  focus,
  locating,
  notice,
  onDismissNotice,
  onSelect,
  onPick,
  onLocate,
}: Props) {
  const { t, locale } = useLocale();
  const s = t.shopForm;
  const e = t.explore;

  const [map, setMap] = useState<L.Map | null>(null);
  const [zoom, setZoom] = useState(11);

  useEffect(() => {
    if (!map || !focus) return;
    map.flyTo(
      [focus.lat, focus.lng],
      focus.zoom ?? Math.max(map.getZoom(), 14),
      { duration: 0.6 },
    );
  }, [focus, map]);

  // Frame the user and all nearby shops when results arrive
  useEffect(() => {
    if (!map || !user || shops.length === 0) return;
    const bounds = L.latLngBounds([[user.lat, user.lng]]);
    shops.forEach((x) => bounds.extend([x.lat, x.lng]));
    if (!map.getBounds().contains(bounds)) {
      map.fitBounds(bounds, {
        paddingTopLeft: [40, 88],
        paddingBottomRight: [64, 40],
        maxZoom: 16,
      });
    }
  }, [map, user, shops]);

  const getBias = useCallback(() => {
    if (map) {
      const c = map.getCenter();
      return { lat: c.lat, lng: c.lng };
    }
    return user;
  }, [map, user]);

  function onSearchSelect(place: PlaceSuggestion) {
    const label = [place.title, place.subtitle].filter(Boolean).join(", ");
    onPick({ lat: place.lat, lng: place.lng }, { label, fly: true });
  }

  const center = user ?? DHAKA;
  const selected = shops.find((x) => x.id === selectedId) ?? null;
  const units = { m: e.meter, km: s.km };

  return (
    <div
      role="region"
      aria-label={e.mapLabel}
      className="relative isolate h-full w-full"
    >
      <MapContainer
        center={[center.lat, center.lng]}
        zoom={user ? 14 : 11}
        minZoom={MIN_ZOOM}
        maxZoom={MAX_ZOOM}
        zoomControl={false}
        doubleClickZoom={false}
        scrollWheelZoom
        touchZoom
        bounceAtZoomLimits={false}
        wheelPxPerZoomLevel={90}
        className="h-full w-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={MAX_ZOOM}
        />
        <MapSync onReady={setMap} onZoom={setZoom} />
        <ClickCatcher onPick={(p) => onPick(p)} />

        {selected && (
          <Circle
            center={[selected.lat, selected.lng]}
            radius={selected.delivery_radius_m}
            interactive={false}
            pathOptions={{
              color: selected.is_open ? "#15803d" : "#6b7280",
              fillColor: selected.is_open ? "#22c55e" : "#9ca3af",
              fillOpacity: 0.14,
              weight: 2,
            }}
          />
        )}

        {shops.map((shop) => (
          <Marker
            key={shop.id}
            position={[shop.lat, shop.lng]}
            icon={shopIcon(shop.is_open, shop.id === selectedId)}
            zIndexOffset={shop.id === selectedId ? 1000 : 0}
            eventHandlers={{ click: () => onSelect(shop.id) }}
          >
            <Popup minWidth={170}>
              <div className="space-y-1.5">
                <div className="text-sm font-semibold leading-snug">
                  {shop.name}
                </div>
                <div className="text-xs text-muted">
                  {shop.is_open ? e.open : e.closed} ·{" "}
                  {e.away.replace(
                    "{d}",
                    formatDistance(shop.distance_m, locale, units),
                  )}
                </div>
                <Link
                  href={`/shop/${shop.id}`}
                  className="popup-link inline-block text-sm font-semibold"
                >
                  {e.viewShop} →
                </Link>
              </div>
            </Popup>
          </Marker>
        ))}

        {user && (
          <Marker
            position={[user.lat, user.lng]}
            icon={userIcon}
            draggable
            zIndexOffset={2000}
            eventHandlers={{
              dragend: (ev) => {
                const ll = (ev.target as L.Marker).getLatLng();
                onPick({ lat: ll.lat, lng: ll.lng });
              },
            }}
          />
        )}
      </MapContainer>

      <div className="absolute inset-x-3 top-3 z-[1000]">
        <div className="w-full sm:max-w-md">
          <PlaceSearch getBias={getBias} onSelect={onSearchSelect} />
        </div>
      </div>

      <div className="absolute right-3 top-[4.5rem] z-[1000] flex flex-col gap-2">
        <div className="overflow-hidden rounded-xl border border-border bg-card shadow-lg">
          <button
            type="button"
            onClick={() => map?.zoomIn()}
            disabled={zoom >= MAX_ZOOM}
            aria-label={s.zoomIn}
            title={s.zoomIn}
            className={groupBtn}
          >
            <Plus className="size-5" aria-hidden />
          </button>
          <div className="h-px bg-border" />
          <button
            type="button"
            onClick={() => map?.zoomOut()}
            disabled={zoom <= MIN_ZOOM}
            aria-label={s.zoomOut}
            title={s.zoomOut}
            className={groupBtn}
          >
            <Minus className="size-5" aria-hidden />
          </button>
        </div>

        <button
          type="button"
          onClick={onLocate}
          disabled={locating}
          aria-label={s.useMyLocation}
          title={s.useMyLocation}
          className={soloBtn}
        >
          {locating ? (
            <LoaderCircle className="size-5 animate-spin" aria-hidden />
          ) : (
            <Crosshair className="size-5" aria-hidden />
          )}
        </button>
      </div>

      {notice && (
        <button
          type="button"
          role="alert"
          onClick={onDismissNotice}
          className="absolute inset-x-3 bottom-3 z-[1000] rounded-xl bg-danger px-4 py-2.5 text-left text-sm text-white shadow-lg sm:max-w-md"
        >
          {notice}
        </button>
      )}

      {!user && !notice && (
        <div className="pointer-events-none absolute inset-x-3 bottom-3 z-[1000] flex justify-center">
          <span className="rounded-full bg-foreground/85 px-4 py-2 text-sm font-medium text-background shadow-lg">
            {s.tapToPlace}
          </span>
        </div>
      )}
    </div>
  );
}
