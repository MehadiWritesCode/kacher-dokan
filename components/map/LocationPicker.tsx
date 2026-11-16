"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Circle,
  MapContainer,
  Marker,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  Crosshair,
  LoaderCircle,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
} from "lucide-react";
import { useLocale } from "@/components/providers/LocaleProvider";
import PlaceSearch from "@/components/map/PlaceSearch";
import RadiusSlider from "@/components/shop/RadiusSlider";
import type { PlaceSuggestion } from "@/lib/utils/geocode";
import { formatKm } from "@/lib/utils/format";

export type LatLng = { lat: number; lng: number };

type Props = {
  value: LatLng | null;
  radiusM: number;
  onChange: (point: LatLng, label?: string) => void;
  onRadiusChange: (radiusM: number) => void;
};

const DHAKA: LatLng = { lat: 23.8103, lng: 90.4125 };
const MIN_ZOOM = 5;
const MAX_ZOOM = 19;

const pinIcon = L.divIcon({
  className: "",
  html: `<div style="position:relative;width:34px;height:34px;border-radius:50% 50% 50% 0;background:#15803d;border:3px solid #fff;box-shadow:0 3px 8px rgba(0,0,0,.45);transform:rotate(-45deg)"><div style="position:absolute;inset:0;margin:auto;width:10px;height:10px;border-radius:9999px;background:#fff"></div></div>`,
  iconSize: [34, 34],
  iconAnchor: [17, 41],
});

// Bounding box of a circle, computed by hand so it works without a map layer
function circleBounds(c: LatLng, radiusM: number) {
  const dLat = radiusM / 111320;
  const dLng = radiusM / (111320 * Math.cos((c.lat * Math.PI) / 180));
  return L.latLngBounds(
    [c.lat - dLat, c.lng - dLng],
    [c.lat + dLat, c.lng + dLng],
  );
}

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
  useMapEvents({
    click: (e) => onPick({ lat: e.latlng.lat, lng: e.latlng.lng }),
  });
  return null;
}

const groupBtn =
  "flex size-11 items-center justify-center text-foreground transition hover:bg-foreground/5 disabled:opacity-40";
const soloBtn =
  "flex size-11 items-center justify-center rounded-xl border border-border bg-card text-foreground shadow-lg transition hover:border-primary hover:text-primary disabled:opacity-60";

export default function LocationPicker({
  value,
  radiusM,
  onChange,
  onRadiusChange,
}: Props) {
  const { t, locale } = useLocale();
  const s = t.shopForm;

  const [map, setMap] = useState<L.Map | null>(null);
  const [zoom, setZoom] = useState(12);
  const [fullscreen, setFullscreen] = useState(false);
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState("");

  const valueRef = useRef(value);
  const fittedRef = useRef(false);
  const radiusRef = useRef(radiusM);

  useEffect(() => {
    valueRef.current = value;
  }, [value]);

  useEffect(() => {
    radiusRef.current = radiusM;
  }, [radiusM]);

  // Keep the whole delivery circle in view
  useEffect(() => {
    const v = valueRef.current;
    if (!map || !v) return;
    const bounds = circleBounds(v, radiusM);
    if (!fittedRef.current || !map.getBounds().contains(bounds)) {
      map.fitBounds(bounds, { padding: [48, 48], maxZoom: 17 });
    }
    fittedRef.current = true;
  }, [map, radiusM]);

  // Re-measure after entering or leaving full screen, then frame the circle again
  useEffect(() => {
    if (!map) return;
    const id = window.setTimeout(() => {
      map.invalidateSize();
      const v = valueRef.current;
      if (v) {
        map.fitBounds(circleBounds(v, radiusRef.current), {
          padding: [64, 64],
          maxZoom: 17,
          animate: false,
        });
      }
    }, 120);
    return () => window.clearTimeout(id);
  }, [fullscreen, map]);

  useEffect(() => {
    if (!fullscreen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFullscreen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [fullscreen]);

  const getBias = useCallback(() => {
    if (map) {
      const c = map.getCenter();
      return { lat: c.lat, lng: c.lng };
    }
    return valueRef.current;
  }, [map]);

  function onMapClick(p: LatLng) {
    const first = !valueRef.current;
    setGeoError("");
    onChange(p);
    if (first && map) {
      map.flyTo([p.lat, p.lng], Math.max(map.getZoom(), 15), { duration: 0.5 });
    }
  }

  function onSearchSelect(place: PlaceSuggestion) {
    setGeoError("");
    const label = [place.title, place.subtitle].filter(Boolean).join(", ");
    onChange({ lat: place.lat, lng: place.lng }, label);
    map?.flyTo([place.lat, place.lng], Math.max(map.getZoom(), 16), {
      duration: 0.6,
    });
  }

  function locate() {
    setGeoError("");
    if (!("geolocation" in navigator)) {
      setGeoError(s.locationUnsupported);
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const p = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        onChange(p);
        map?.flyTo([p.lat, p.lng], Math.max(map.getZoom(), 16), {
          duration: 0.6,
        });
        setLocating(false);
      },
      (err) => {
        setGeoError(
          err.code === err.PERMISSION_DENIED
            ? s.locationDenied
            : s.locationFailed,
        );
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 },
    );
  }

  const center = value ?? DHAKA;
  const radiusKm = formatKm(radiusM, locale);

  const safeTop = fullscreen
    ? "top-[calc(0.75rem+env(safe-area-inset-top))]"
    : "top-3";
  const controlsTop = fullscreen
    ? "top-[calc(4.5rem+env(safe-area-inset-top))]"
    : "top-[4.5rem]";

  return (
    <div
      className={
        fullscreen ? "fixed inset-0 z-[100] bg-background" : "relative isolate"
      }
    >
      <div
        className={
          fullscreen
            ? "h-full w-full"
            : "h-[68dvh] min-h-[24rem] max-h-[40rem] overflow-hidden border-y border-border sm:h-[30rem] sm:min-h-0 sm:rounded-2xl sm:border"
        }
      >
        <MapContainer
          center={[center.lat, center.lng]}
          zoom={value ? 16 : 12}
          minZoom={MIN_ZOOM}
          maxZoom={MAX_ZOOM}
          zoomControl={false}
          scrollWheelZoom
          touchZoom
          doubleClickZoom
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
          <ClickCatcher onPick={onMapClick} />

          {value && (
            <>
              <Circle
                center={[value.lat, value.lng]}
                radius={radiusM}
                interactive={false}
                pathOptions={{
                  color: "#15803d",
                  fillColor: "#22c55e",
                  fillOpacity: 0.16,
                  weight: 2,
                }}
              />
              <Marker
                position={[value.lat, value.lng]}
                icon={pinIcon}
                draggable
                eventHandlers={{
                  dragend: (e) => {
                    const ll = (e.target as L.Marker).getLatLng();
                    onChange({ lat: ll.lat, lng: ll.lng });
                  },
                }}
              />
            </>
          )}
        </MapContainer>
      </div>

      {/* Search */}
      <div className={`absolute inset-x-3 z-[1000] ${safeTop}`}>
        <div className="w-full sm:max-w-md">
          <PlaceSearch getBias={getBias} onSelect={onSearchSelect} />
        </div>
      </div>

      {/* Map controls */}
      <div
        className={`absolute right-3 z-[1000] flex flex-col gap-2 ${controlsTop}`}
      >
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
          onClick={locate}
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

        <button
          type="button"
          onClick={() => setFullscreen((v) => !v)}
          aria-label={fullscreen ? s.exitFullscreen : s.fullscreen}
          title={fullscreen ? s.exitFullscreen : s.fullscreen}
          className={soloBtn}
        >
          {fullscreen ? (
            <Minimize2 className="size-5" aria-hidden />
          ) : (
            <Maximize2 className="size-5" aria-hidden />
          )}
        </button>
      </div>

      {/* Errors */}
      {geoError && (
        <button
          type="button"
          role="alert"
          onClick={() => setGeoError("")}
          className={`absolute inset-x-3 z-[1000] rounded-xl bg-danger px-4 py-2.5 text-left text-sm text-white shadow-lg md:right-auto md:max-w-sm ${
            fullscreen ? "bottom-[13.5rem] md:bottom-[13rem]" : "bottom-14"
          }`}
        >
          {geoError}
        </button>
      )}

      {/* Hint or radius chip */}
      {!value ? (
        <div
          className={`pointer-events-none absolute inset-x-3 z-[1000] flex justify-center ${
            fullscreen ? "bottom-48 md:bottom-10" : "bottom-3"
          }`}
        >
          <span className="rounded-full bg-foreground/85 px-4 py-2 text-sm font-medium text-background shadow-lg">
            {s.tapToPlace}
          </span>
        </div>
      ) : (
        !fullscreen && (
          <span className="font-num pointer-events-none absolute bottom-3 left-3 z-[1000] rounded-full border border-border bg-card px-3 py-0.5 text-sm font-semibold text-primary shadow-lg">
            {" "}
            {radiusKm} {s.km}
          </span>
        )
      )}

      {/* Full screen: bottom sheet on phones, compact corner card on desktop */}
      {fullscreen && (
        <div className="absolute inset-x-0 bottom-0 z-[900] space-y-3 rounded-t-3xl border-t border-border bg-card px-5 pb-[calc(1.75rem+env(safe-area-inset-bottom))] pt-4 shadow-2xl md:inset-x-auto md:bottom-8 md:left-4 md:w-80 md:space-y-3 md:rounded-2xl md:border md:px-4 md:pb-4 md:pt-3.5">
          <RadiusSlider value={radiusM} onChange={onRadiusChange} compact />
          <button
            type="button"
            onClick={() => setFullscreen(false)}
            className="w-full rounded-xl bg-primary py-3 font-semibold text-primary-foreground transition hover:bg-primary-hover md:py-2 md:text-sm"
          >
            {s.done}
          </button>
        </div>
      )}
    </div>
  );
}
