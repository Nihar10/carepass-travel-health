"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  CITIES,
  CLINICS,
  LANGUAGES,
  SYMPTOMS,
  SymptomCategory,
  findPartnerBySlug,
} from "@/lib/data";
import type { NearbyFacility } from "@/app/api/nearby/route";

function ClinicsContent() {
  const searchParams = useSearchParams();
  const initialCity = searchParams.get("city") || "Goa";
  const initialSymptom = (searchParams.get("symptom") as SymptomCategory) || "stomach";
  const initialLang = searchParams.get("lang") || "English";
  const initialLat = searchParams.get("lat") || "";
  const initialLng = searchParams.get("lng") || "";
  const refSlug = searchParams.get("ref") || "";

  const [city, setCity] = useState(initialCity);
  const [symptom, setSymptom] = useState<SymptomCategory>(initialSymptom);
  const [language, setLanguage] = useState(initialLang);
  const [coords, setCoords] = useState<{ lat: string; lng: string } | null>(
    initialLat && initialLng ? { lat: initialLat, lng: initialLng } : null
  );

  const [nearby, setNearby] = useState<NearbyFacility[]>([]);
  const [nearbyLoading, setNearbyLoading] = useState(true);
  const [nearbyError, setNearbyError] = useState("");

  const partner = findPartnerBySlug(refSlug);

  useEffect(() => {
    let cancelled = false;
    async function loadNearby() {
      setNearbyLoading(true);
      setNearbyError("");
      try {
        const qs = coords
          ? `lat=${encodeURIComponent(coords.lat)}&lng=${encodeURIComponent(coords.lng)}`
          : `city=${encodeURIComponent(city)}`;
        const res = await fetch(`/api/nearby?${qs}`);
        const data = (await res.json()) as {
          facilities?: NearbyFacility[];
          error?: string;
        };
        if (!cancelled) {
          setNearby(data.facilities || []);
          if (!res.ok && data.error) {
            setNearbyError(data.error);
          }
        }
      } catch {
        if (!cancelled) {
          setNearbyError("Could not load live OpenStreetMap facilities.");
        }
      } finally {
        if (!cancelled) setNearbyLoading(false);
      }
    }
    loadNearby();
    return () => {
      cancelled = true;
    };
  }, [city, coords]);

  function handleUseLiveGps() {
    if (!navigator.geolocation) return;
    setNearbyLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          lat: pos.coords.latitude.toFixed(5),
          lng: pos.coords.longitude.toFixed(5),
        });
      },
      () => {
        setNearbyLoading(false);
        setNearbyError("Location access denied. Showing results by city name.");
      },
      { timeout: 8000 }
    );
  }

  // Filter CarePass Verified clinics by city (case-insensitive)
  const matchedClinics = CLINICS.filter(
    (c) => c.city.toLowerCase() === city.toLowerCase()
  ).sort((a, b) => {
    const aSpec = a.specialties.includes(symptom) ? 1 : 0;
    const bSpec = b.specialties.includes(symptom) ? 1 : 0;
    if (aSpec !== bSpec) return bSpec - aSpec;

    const aLang = a.languages.includes(language) ? 1 : 0;
    const bLang = b.languages.includes(language) ? 1 : 0;
    if (aLang !== bLang) return bLang - aLang;

    return a.distanceKm - b.distanceKm;
  });

  const symptomObj = SYMPTOMS.find((s) => s.id === symptom);

  function buildBookHref(clinicId: string) {
    const params = new URLSearchParams({
      city,
      symptom,
      lang: language,
    });
    if (refSlug) params.set("ref", refSlug);
    return `/book/${clinicId}?${params.toString()}`;
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-6">
      <div className="mb-4 flex items-center justify-between">
        <Link
          href={refSlug ? `/?ref=${refSlug}` : "/"}
          className="text-xs font-medium text-teal-700 hover:underline"
        >
          &larr; Change triage details
        </Link>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleUseLiveGps}
            className="rounded-full border border-teal-200 bg-teal-50 px-2.5 py-1 text-[11px] font-semibold text-teal-800 hover:bg-teal-100 cursor-pointer"
          >
            {coords ? "GPS Active (Refresh)" : "Use Live GPS"}
          </button>
          {partner && (
            <span className="rounded-full bg-teal-50 border border-teal-200 px-2.5 py-0.5 text-[11px] font-medium text-teal-800">
              Referred by {partner.name}
            </span>
          )}
        </div>
      </div>

      {/* Live filter bar */}
      <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-[11px] font-semibold uppercase text-slate-400 mb-1">
              City
            </label>
            <select
              value={CITIES.includes(city as (typeof CITIES)[number]) ? city : "__custom__"}
              onChange={(e) => {
                if (e.target.value !== "__custom__") {
                  setCoords(null);
                  setCity(e.target.value);
                }
              }}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-800"
            >
              {CITIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
              {!CITIES.includes(city as (typeof CITIES)[number]) && (
                <option value="__custom__">{city}</option>
              )}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold uppercase text-slate-400 mb-1">
              Symptom
            </label>
            <select
              value={symptom}
              onChange={(e) => setSymptom(e.target.value as SymptomCategory)}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-800"
            >
              {SYMPTOMS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold uppercase text-slate-400 mb-1">
              Language
            </label>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-800"
            >
              {LANGUAGES.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* 10-Min Video Triage Option */}
      <div className="mb-6 rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-50 to-teal-50 p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-600 px-2.5 py-0.5 text-[11px] font-semibold text-white mb-2">
              Works anywhere • Not sure if you need a clinic?
            </div>
            <h2 className="text-base font-bold text-slate-900">
              10-Min Video Triage with an English-Speaking GP
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Get immediate advice on whether you just need pharmacy meds/ORS or an in-person visit.
            </p>
          </div>
          <div className="shrink-0 flex sm:flex-col items-center sm:items-end justify-between gap-2">
            <div className="text-right">
              <div className="text-lg font-bold text-slate-900">₹299</div>
              <div className="text-[11px] text-slate-500">Fixed • Wait &lt; 10 min</div>
            </div>
            <Link
              href={buildBookHref("video-triage")}
              className="rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors"
            >
              Start Video Triage
            </Link>
          </div>
        </div>
      </div>

      {/* Tier 1: CarePass Verified Clinics */}
      <div className="mb-3 flex items-baseline justify-between">
        <h1 className="text-lg font-bold text-slate-900">
          Tier 1: CarePass Verified Clinics ({matchedClinics.length})
        </h1>
        <span className="text-xs text-slate-500">
          {symptomObj?.label} • {language}
        </span>
      </div>

      {matchedClinics.length === 0 ? (
        <div className="mb-8 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
          <strong>No CarePass Verified partner clinics in {city} yet.</strong> Showing real nearby hospitals &amp; clinics via Live GPS / OpenStreetMap below, or use <strong>10-Min Video Triage</strong> above.
        </div>
      ) : (
        <div className="mb-8 space-y-4">
          {matchedClinics.map((clinic) => {
            const matchesLanguage = clinic.languages.includes(language);
            const matchesSymptom = clinic.specialties.includes(symptom);

            return (
              <div
                key={clinic.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs hover:border-teal-300 transition-colors"
              >
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-bold text-slate-900">
                        {clinic.name}
                      </h3>
                      <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                        Verified Reg #{clinic.regNumber}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-600">
                      {clinic.doctorName} &bull; {clinic.area} ({clinic.distanceKm} km away)
                    </p>
                  </div>

                  <div className="flex items-center gap-2 text-xs">
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-semibold ${
                        clinic.is24x7
                          ? "bg-teal-50 text-teal-700 border border-teal-200"
                          : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {clinic.openHours}
                    </span>
                    <span className="text-slate-500">~{clinic.waitTimeMins}m wait</span>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {clinic.languages.map((lang) => (
                    <span
                      key={lang}
                      className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${
                        lang === language
                          ? "bg-teal-600 text-white"
                          : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      Speaks {lang}
                    </span>
                  ))}
                  {clinic.acceptsUpi && (
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                      UPI Accepted
                    </span>
                  )}
                  {clinic.acceptsCard && (
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                      Intl Cards
                    </span>
                  )}
                  {clinic.insuranceReceiptReady && (
                    <span className="rounded-md bg-amber-50 border border-amber-200 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                      Insurance Receipt
                    </span>
                  )}
                  {!matchesLanguage && (
                    <span className="rounded-md bg-rose-50 px-2 py-0.5 text-[11px] font-medium text-rose-700">
                      No {language} listed (English available)
                    </span>
                  )}
                  {!matchesSymptom && (
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                      General Care
                    </span>
                  )}
                </div>

                <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
                    <div>
                      <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Locked Consultation Fee
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Night / After-hours: ₹{clinic.consultFeeNight}
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-xl font-bold text-slate-900">
                        ₹{clinic.consultFeeDay}
                      </span>
                      <span className="ml-1 text-xs font-medium text-emerald-700">
                        Fixed
                      </span>
                    </div>
                  </div>

                  <div className="mt-2.5 space-y-1">
                    <div className="text-[11px] font-semibold text-slate-500">
                      Transparent add-on estimates (only if needed):
                    </div>
                    {clinic.priceItems.map((item) => (
                      <div
                        key={item.serviceName}
                        className="flex items-center justify-between text-xs text-slate-700"
                      >
                        <span>{item.serviceName}</span>
                        <span className="font-mono font-medium">
                          ₹{item.minPrice}–₹{item.maxPrice}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between gap-3">
                  <a
                    href={clinic.mapsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-medium text-slate-600 hover:text-slate-900 underline"
                  >
                    View on Google Maps
                  </a>
                  <Link
                    href={buildBookHref(clinic.id)}
                    className="rounded-xl bg-teal-600 px-5 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-xs hover:bg-teal-700 transition-colors"
                  >
                    Lock ₹{clinic.consultFeeDay} Price &amp; Book &rarr;
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Tier 2: Live GPS / OpenStreetMap Fallback */}
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="text-base font-bold text-slate-900">
          Tier 2: Live Nearby Hospitals &amp; Pharmacies (OpenStreetMap)
        </h2>
        <span className="text-[11px] text-slate-500">
          {coords ? `GPS (${coords.lat}, ${coords.lng})` : `Around ${city}`}
        </span>
      </div>

      {nearbyLoading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 text-xs text-slate-500">
          Scanning OpenStreetMap for real hospitals, clinics &amp; pharmacies within 8 km...
        </div>
      ) : nearbyError ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-700">
          {nearbyError}
        </div>
      ) : nearby.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 text-xs text-slate-500">
          No OpenStreetMap facilities returned within 8 km. Try clicking &ldquo;Use Live GPS&rdquo; or a major nearby city.
        </div>
      ) : (
        <div className="space-y-2.5">
          {nearby.map((fac) => (
            <div
              key={fac.id}
              className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-slate-900">
                    {fac.name}
                  </span>
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-600">
                    {fac.type}
                  </span>
                  <span className="rounded bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-medium text-amber-800">
                    Unverified • Price not locked
                  </span>
                </div>
                <div className="mt-1 text-xs text-slate-500">
                  {fac.distanceKm} km away
                  {fac.address ? ` • ${fac.address}` : ""}
                  {fac.openingHours ? ` • ${fac.openingHours}` : ""}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 text-xs">
                {fac.phone && (
                  <a
                    href={`tel:${fac.phone}`}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    Call
                  </a>
                )}
                <a
                  href={fac.mapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-lg bg-slate-900 px-3 py-1.5 font-semibold text-white hover:bg-slate-800"
                >
                  Maps &rarr;
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ClinicsPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-3xl p-6 text-sm text-slate-500">Finding verified clinics...</div>}>
      <ClinicsContent />
    </Suspense>
  );
}
