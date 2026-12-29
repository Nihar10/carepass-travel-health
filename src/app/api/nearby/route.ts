import { NextRequest, NextResponse } from "next/server";

export interface NearbyFacility {
  id: string;
  name: string;
  type: "hospital" | "clinic" | "doctors" | "pharmacy";
  lat: number;
  lng: number;
  distanceKm: number;
  phone?: string;
  openingHours?: string;
  address?: string;
  mapsUrl: string;
}

const CITY_COORDS: Record<string, { lat: number; lng: number }> = {
  goa: { lat: 15.5736, lng: 73.7407 }, // Anjuna / North Goa
  rishikesh: { lat: 30.129, lng: 78.323 }, // Tapovan
  jaipur: { lat: 26.9124, lng: 75.7873 }, // C-Scheme
  pondicherry: { lat: 11.9341, lng: 79.8306 }, // White Town
  udaipur: { lat: 24.5854, lng: 73.7125 },
  delhi: { lat: 28.6139, lng: 77.209 },
  mumbai: { lat: 19.076, lng: 72.8777 },
  bengaluru: { lat: 12.9716, lng: 77.5946 },
};

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 10) / 10;
}

interface OverpassElement {
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const latParam = searchParams.get("lat");
  const lngParam = searchParams.get("lng");
  const cityParam = (searchParams.get("city") || "").trim().toLowerCase();

  let lat = latParam ? parseFloat(latParam) : NaN;
  let lng = lngParam ? parseFloat(lngParam) : NaN;

  if (Number.isNaN(lat) || Number.isNaN(lng)) {
    const preset = CITY_COORDS[cityParam];
    if (preset) {
      lat = preset.lat;
      lng = preset.lng;
    } else if (cityParam) {
      // Geocode unknown city via OpenStreetMap Nominatim
      try {
        const geoRes = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(cityParam)}`,
          {
            headers: { "User-Agent": "CarePassTravelHealth/0.1" },
            signal: AbortSignal.timeout(5000),
          }
        );
        if (geoRes.ok) {
          const geoData = (await geoRes.json()) as Array<{ lat: string; lon: string }>;
          if (geoData[0]) {
            lat = parseFloat(geoData[0].lat);
            lng = parseFloat(geoData[0].lon);
          }
        }
      } catch {
        // Fallback below
      }
    }
  }

  if (Number.isNaN(lat) || Number.isNaN(lng)) {
    return NextResponse.json(
      { error: "Provide valid lat/lng or city name", facilities: [] },
      { status: 400 }
    );
  }

  const query = `
    [out:json][timeout:10];
    (
      node["amenity"~"hospital|clinic|doctors|pharmacy"](around:8000,${lat},${lng});
      way["amenity"~"hospital|clinic|doctors|pharmacy"](around:8000,${lat},${lng});
    );
    out center 25;
  `;

  try {
    const res = await fetch("https://overpass-api.de/api/interpreter", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: `data=${encodeURIComponent(query)}`,
      signal: AbortSignal.timeout(10000),
    });

    if (!res.ok) {
      return NextResponse.json(
        { error: "Overpass API unavailable", facilities: [], center: { lat, lng } },
        { status: 502 }
      );
    }

    const data = (await res.json()) as { elements?: OverpassElement[] };
    const elements = data.elements || [];

    const seen = new Set<string>();
    const facilities: NearbyFacility[] = [];

    for (const el of elements) {
      const tags = el.tags || {};
      const name = tags.name || tags["name:en"];
      if (!name) continue;

      const fLat = el.lat ?? el.center?.lat;
      const fLng = el.lon ?? el.center?.lon;
      if (typeof fLat !== "number" || typeof fLng !== "number") continue;

      const key = name.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);

      const amenity = tags.amenity as NearbyFacility["type"];
      const addressParts = [tags["addr:street"], tags["addr:suburb"], tags["addr:city"]].filter(
        Boolean
      );

      facilities.push({
        id: `osm-${el.id}`,
        name,
        type: amenity || "clinic",
        lat: fLat,
        lng: fLng,
        distanceKm: haversineKm(lat, lng, fLat, fLng),
        phone: tags.phone || tags["contact:phone"],
        openingHours: tags.opening_hours,
        address: addressParts.length > 0 ? addressParts.join(", ") : undefined,
        mapsUrl: `https://maps.google.com/?q=${fLat},${fLng}`,
      });
    }

    facilities.sort((a, b) => a.distanceKm - b.distanceKm);

    return NextResponse.json({
      center: { lat, lng },
      facilities: facilities.slice(0, 15),
    });
  } catch {
    return NextResponse.json(
      { error: "Could not reach OpenStreetMap right now", facilities: [], center: { lat, lng } },
      { status: 504 }
    );
  }
}
