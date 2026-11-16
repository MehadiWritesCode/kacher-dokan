export type GeoResult = { lat: number; lng: number; label: string };

type NominatimRow = { lat: string; lon: string; display_name: string };

export async function searchPlace(
  query: string,
  lang: string,
  signal?: AbortSignal,
): Promise<GeoResult | null> {
  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("limit", "1");
  url.searchParams.set("countrycodes", "bd");
  url.searchParams.set("q", query);

  const res = await fetch(url, {
    headers: { "Accept-Language": lang },
    signal,
  });
  if (!res.ok) throw new Error("Geocoding request failed");

  const rows = (await res.json()) as NominatimRow[];
  const hit = rows[0];
  if (!hit) return null;

  return {
    lat: Number(hit.lat),
    lng: Number(hit.lon),
    label: hit.display_name,
  };
}
