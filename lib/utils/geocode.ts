export type PlaceSuggestion = {
  id: string;
  title: string;
  subtitle: string;
  lat: number;
  lng: number;
};

type Bias = { lat: number; lng: number } | null;

// Bangladesh: minLon, minLat, maxLon, maxLat
const BD_BBOX = "88.0,20.5,92.7,26.7";

const clean = (v?: string | null) => (v ?? "").trim();

type PhotonFeature = {
  geometry: { coordinates: [number, number] };
  properties: {
    osm_id?: number;
    osm_type?: string;
    name?: string;
    housenumber?: string;
    street?: string;
    locality?: string;
    district?: string;
    city?: string;
    state?: string;
  };
};

function fromPhoton(f: PhotonFeature): PlaceSuggestion | null {
  const p = f.properties;
  const [lng, lat] = f.geometry.coordinates;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;

  const street = [clean(p.housenumber), clean(p.street)]
    .filter(Boolean)
    .join(" ");
  const title =
    clean(p.name) ||
    street ||
    clean(p.locality) ||
    clean(p.district) ||
    clean(p.city);
  if (!title) return null;

  const parts = [
    clean(p.name) ? street : "",
    clean(p.locality),
    clean(p.district),
    clean(p.city),
    clean(p.state),
  ].filter((x) => x && x !== title);

  return {
    id: `${p.osm_type ?? "x"}${p.osm_id ?? `${lat},${lng}`}`,
    title,
    subtitle: [...new Set(parts)].join(", "),
    lat,
    lng,
  };
}

async function viaPhoton(
  query: string,
  bias: Bias,
  signal?: AbortSignal,
): Promise<PlaceSuggestion[]> {
  const url = new URL("https://photon.komoot.io/api/");
  url.searchParams.set("q", query);
  url.searchParams.set("limit", "7");
  url.searchParams.set("bbox", BD_BBOX);
  if (bias) {
    url.searchParams.set("lat", String(bias.lat));
    url.searchParams.set("lon", String(bias.lng));
  }

  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`Photon ${res.status}`);

  const json = (await res.json()) as { features?: PhotonFeature[] };
  return (json.features ?? [])
    .map(fromPhoton)
    .filter((x): x is PlaceSuggestion => x !== null);
}

type NominatimRow = {
  place_id: number;
  lat: string;
  lon: string;
  name?: string;
  display_name: string;
};

async function viaNominatim(
  query: string,
  signal?: AbortSignal,
): Promise<PlaceSuggestion[]> {
  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("limit", "6");
  url.searchParams.set("countrycodes", "bd");
  url.searchParams.set("q", query);

  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`Nominatim ${res.status}`);

  const rows = (await res.json()) as NominatimRow[];
  return rows.map((r) => {
    const segments = r.display_name.split(",").map((x) => x.trim());
    return {
      id: `n${r.place_id}`,
      title: clean(r.name) || segments[0] || r.display_name,
      subtitle: segments.slice(1, 4).join(", "),
      lat: Number(r.lat),
      lng: Number(r.lon),
    };
  });
}

function dedupe(list: PlaceSuggestion[]): PlaceSuggestion[] {
  const seen = new Set<string>();
  return list.filter((x) => {
    const key = `${x.title}|${x.subtitle}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export async function suggestPlaces(
  query: string,
  bias: Bias,
  signal?: AbortSignal,
): Promise<PlaceSuggestion[]> {
  try {
    return dedupe(await viaPhoton(query, bias, signal));
  } catch (err) {
    if (signal?.aborted) throw err;
    return dedupe(await viaNominatim(query, signal));
  }
}
