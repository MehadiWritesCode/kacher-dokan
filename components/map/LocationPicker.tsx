"use client";

import { useEffect, useRef } from "react";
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

export type LatLng = { lat: number; lng: number };
export type MapFocus = LatLng & { nonce: number };

type Props = {
  value: LatLng | null;
  radiusM: number;
  focus: MapFocus | null;
  onChange: (point: LatLng) => void;
};

const DHAKA: LatLng = { lat: 23.8103, lng: 90.4125 };

// Custom pin, since the default Leaflet marker icon breaks in bundlers
const pinIcon = L.divIcon({
  className: "",
  html: `<div style="width:32px;height:32px;border-radius:50% 50% 50% 0;background:#15803d;border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.4);transform:rotate(-45deg)"></div>`,
  iconSize: [32, 32],
  iconAnchor: [16, 32],
});

function ClickHandler({ onPick }: { onPick: (point: LatLng) => void }) {
  useMapEvents({
    click: (e) => onPick({ lat: e.latlng.lat, lng: e.latlng.lng }),
  });
  return null;
}

function MapController({
  focus,
  value,
  radiusM,
}: {
  focus: MapFocus | null;
  value: LatLng | null;
  radiusM: number;
}) {
  const map = useMap();
  const valueRef = useRef(value);

  useEffect(() => {
    valueRef.current = value;
  }, [value]);

  // Fly to GPS or search results
  useEffect(() => {
    if (!focus) return;
    map.flyTo([focus.lat, focus.lng], Math.max(map.getZoom(), 16), {
      duration: 0.6,
    });
  }, [focus, map]);

  // Keep the whole delivery circle in view when the radius changes
  useEffect(() => {
    const v = valueRef.current;
    if (!v) return;
    map.fitBounds(L.circle([v.lat, v.lng], { radius: radiusM }).getBounds(), {
      padding: [24, 24],
      maxZoom: 17,
    });
  }, [radiusM, map]);

  return null;
}

export default function LocationPicker({
  value,
  radiusM,
  focus,
  onChange,
}: Props) {
  const center = value ?? DHAKA;

  return (
    // isolate keeps Leaflet's high z-index panes below the sticky navbar
    <div className="relative isolate overflow-hidden rounded-2xl border border-border">
      <MapContainer
        center={[center.lat, center.lng]}
        zoom={value ? 16 : 12}
        scrollWheelZoom={false}
        className="h-80 w-full sm:h-96"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <ClickHandler onPick={onChange} />
        <MapController focus={focus} value={value} radiusM={radiusM} />

        {value && (
          <>
            <Circle
              center={[value.lat, value.lng]}
              radius={radiusM}
              pathOptions={{
                color: "#15803d",
                fillColor: "#22c55e",
                fillOpacity: 0.15,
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
  );
}
