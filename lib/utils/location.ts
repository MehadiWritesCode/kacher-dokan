export type SavedLocation = { lat: number; lng: number; label?: string };

export const LOCATION_KEY = "kacher-dokan:location";
export const LOCATION_EVENT = "kacher-dokan:location-change";

let memoryRaw: string | null = null;

export function readRawLocation(): string | null {
  try {
    const value = localStorage.getItem(LOCATION_KEY);
    if (value !== null) return value;
  } catch {
    // Storage unavailable, fall back to memory
  }
  return memoryRaw;
}

export function parseLocation(raw: string | null): SavedLocation | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as Partial<SavedLocation>;
    if (typeof v.lat !== "number" || typeof v.lng !== "number") return null;
    if (!Number.isFinite(v.lat) || !Number.isFinite(v.lng)) return null;
    if (Math.abs(v.lat) > 90 || Math.abs(v.lng) > 180) return null;
    return {
      lat: v.lat,
      lng: v.lng,
      label: typeof v.label === "string" ? v.label : undefined,
    };
  } catch {
    return null;
  }
}

export function saveLocation(loc: SavedLocation) {
  const raw = JSON.stringify(loc);
  memoryRaw = raw;
  try {
    localStorage.setItem(LOCATION_KEY, raw);
  } catch {
    // Storage unavailable, memory copy is used instead
  }
  window.dispatchEvent(new Event(LOCATION_EVENT));
}
