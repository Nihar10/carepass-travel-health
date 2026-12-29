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

const CITY_COORDS: Record<string, { lat: number; lng: number; label: string }> = {
  goa: { lat: 15.5736, lng: 73.7407, label: "Goa" },
  rishikesh: { lat: 30.129, lng: 78.323, label: "Rishikesh" },
  jaipur: { lat: 26.9124, lng: 75.7873, label: "Jaipur" },
  pondicherry: { lat: 11.9341, lng: 79.8306, label: "Pondicherry" },
  "new delhi": { lat: 28.6139, lng: 77.209, label: "New Delhi" },
  delhi: { lat: 28.6139, lng: 77.209, label: "Delhi" },
  udaipur: { lat: 24.5854, lng: 73.7125, label: "Udaipur" },
  mumbai: { lat: 19.076, lng: 72.8777, label: "Mumbai" },
  bengaluru: { lat: 12.9716, lng: 77.5946, label: "Bengaluru" },
  bangalore: { lat: 12.9716, lng: 77.5946, label: "Bengaluru" },
  manali: { lat: 32.2432, lng: 77.1892, label: "Manali" },
  varanasi: { lat: 25.3176, lng: 82.9739, label: "Varanasi" },
  kochi: { lat: 9.9312, lng: 76.2673, label: "Kochi" },
  hyderabad: { lat: 17.385, lng: 78.4867, label: "Hyderabad" },
  chennai: { lat: 13.0827, lng: 80.2707, label: "Chennai" },
  kolkata: { lat: 22.5726, lng: 88.3639, label: "Kolkata" },
  pune: { lat: 18.5204, lng: 73.8567, label: "Pune" },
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

async function queryOverpass(query: string): Promise<OverpassElement[]> {
  const endpoints = [
    "https://overpass-api.de/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
    "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
  ];

  for (const url of endpoints) {
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: `data=${encodeURIComponent(query)}`,
        signal: AbortSignal.timeout(7000),
      });
      if (res.ok) {
        const data = (await res.json()) as { elements?: OverpassElement[] };
        return data.elements || [];
      }
    } catch {
      // Try next mirror
    }
  }
  throw new Error("All Overpass mirrors timed out");
}

async function fallbackNominatimHospitals(
  lat: number,
  lng: number
): Promise<NearbyFacility[]> {
  const delta = 0.045; // ~5 km box
  const viewbox = `${lng - delta},${lat + delta},${lng + delta},${lat - delta}`;
  const results: NearbyFacility[] = [];
  const seen = new Set<string>();

  for (const term of ["hospital", "clinic"]) {
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&q=${term}&viewbox=${viewbox}&bounded=1&limit=12&extratags=1`;
      const res = await fetch(url, {
        headers: { "User-Agent": "CarePassTravelHealth/0.1" },
        signal: AbortSignal.timeout(5000),
      });
      if (!res.ok) continue;
      const items = (await res.json()) as Array<{
        place_id: number;
        lat: string;
        lon: string;
        display_name: string;
        name?: string;
        extratags?: Record<string, string>;
      }>;

      for (const item of items) {
        const name = item.name || item.display_name.split(",")[0]?.trim();
        if (!name) continue;
        const key = name.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);

        const fLat = parseFloat(item.lat);
        const fLng = parseFloat(item.lon);
        results.push({
          id: `nom-${item.place_id}`,
          name,
          type: term as "hospital" | "clinic",
          lat: fLat,
          lng: fLng,
          distanceKm: haversineKm(lat, lng, fLat, fLng),
          phone: item.extratags?.phone || item.extratags?.["contact:phone"],
          openingHours: item.extratags?.opening_hours,
          address: item.display_name.split(",").slice(1, 3).join(", ").trim() || undefined,
          mapsUrl: `https://maps.google.com/?q=${fLat},${fLng}`,
        });
      }
    } catch {
      // Continue
    }
  }

  results.sort((a, b) => a.distanceKm - b.distanceKm);
  return results.slice(0, 15);
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const latParam = searchParams.get("lat");
  const lngParam = searchParams.get("lng");
  const rawCity = (searchParams.get("city") || "").trim();
  const cityKey = rawCity.toLowerCase();

  let lat = latParam ? parseFloat(latParam) : NaN;
  let lng = lngParam ? parseFloat(lngParam) : NaN;
  let locationLabel = rawCity;

  // Case 1: Live GPS coordinates provided -> reverse geocode to get real city name
  if (!Number.isNaN(lat) && !Number.isNaN(lng)) {
    if (!locationLabel) {
      try {
        const revRes = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`,
          {
            headers: { "User-Agent": "CarePassTravelHealth/0.1" },
            signal: AbortSignal.timeout(4000),
          }
        );
        if (revRes.ok) {
          const revData = (await revRes.json()) as {
            address?: {
              city?: string;
              town?: string;
              village?: string;
              state_district?: string;
              state?: string;
            };
          };
          const addr = revData.address;
          locationLabel =
            addr?.city ||
            addr?.town ||
            addr?.village ||
            addr?.state_district ||
            addr?.state ||
            "Your Live Location";
        }
      } catch {
        locationLabel = "Your Live Location";
      }
    }
  } else {
    // Case 2: City name provided -> resolve from preset or Nominatim
    const preset = CITY_COORDS[cityKey];
    if (preset) {
      lat = preset.lat;
      lng = preset.lng;
      locationLabel = preset.label;
    } else if (rawCity) {
      try {
        const geoRes = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(rawCity)}`,
          {
            headers: { "User-Agent": "CarePassTravelHealth/0.1" },
            signal: AbortSignal.timeout(5000),
          }
        );
        if (geoRes.ok) {
          const geoData = (await geoRes.json()) as Array<{
            lat: string;
            lon: string;
            display_name?: string;
          }>;
          if (geoData[0]) {
            lat = parseFloat(geoData[0].lat);
            lng = parseFloat(geoData[0].lon);
            locationLabel = rawCity;
          }
        }
      } catch {
        // Handled below
      }
    }
  }

  if (Number.isNaN(lat) || Number.isNaN(lng)) {
    return NextResponse.json(
      {
        error: `Could not find coordinates for "${rawCity || "location"}". Try another city name or Use Live GPS.`,
        facilities: [],
        locationLabel: rawCity || "Unknown",
      },
      { status: 400 }
    );
  }

  const query = `
    [out:json][timeout:6];
    (
      nwr["amenity"~"hospital|clinic|doctors|pharmacy"](around:4000,${lat},${lng});
    );
    out center 25;
  `;

  try {
    const elements = await queryOverpass(query);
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

    if (facilities.length > 0) {
      return NextResponse.json({
        center: { lat, lng },
        locationLabel,
        facilities: facilities.slice(0, 15),
      });
    }
  } catch {
    // Fall through to Nominatim hospital fallback
  }

  // Fast Nominatim fallback if Overpass timed out or returned empty
  try {
    const fallback = await fallbackNominatimHospitals(lat, lng);
    return NextResponse.json({
      center: { lat, lng },
      locationLabel,
      facilities: fallback,
    });
  } catch {
    return NextResponse.json(
      {
        error: "Could not reach OpenStreetMap right now. Please try again in a moment.",
        facilities: [],
        center: { lat, lng },
        locationLabel,
      },
      { status: 504 }
    );
  }
}
