"use client";

import { Suspense, useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  CITIES,
  LANGUAGES,
  SYMPTOMS,
  SymptomCategory,
  findPartnerBySlug,
} from "@/lib/data";

function HomeTriageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const refSlug = searchParams.get("ref");
  const partner = findPartnerBySlug(refSlug);

  const [city, setCity] = useState<string>(partner?.city ?? "Goa");
  const [customCity, setCustomCity] = useState<string>("");
  const [symptom, setSymptom] = useState<SymptomCategory>("stomach");
  const [language, setLanguage] = useState<string>("English");
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState("");

  useEffect(() => {
    if (partner?.city) {
      setCity(partner.city);
    }
  }, [partner]);

  function handleFindDoctors(e: React.FormEvent) {
    e.preventDefault();
    const chosenCity = customCity.trim() || city;
    const params = new URLSearchParams({
      city: chosenCity,
      symptom,
      lang: language,
    });
    if (refSlug) params.set("ref", refSlug);
    router.push(`/clinics?${params.toString()}`);
  }

  function handleUseGps() {
    if (!navigator.geolocation) {
      setGpsError("GPS is not supported by your browser.");
      return;
    }
    setGpsError("");
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsLoading(false);
        const params = new URLSearchParams({
          lat: pos.coords.latitude.toFixed(5),
          lng: pos.coords.longitude.toFixed(5),
          symptom,
          lang: language,
        });
        if (refSlug) params.set("ref", refSlug);
        router.push(`/clinics?${params.toString()}`);
      },
      () => {
        setGpsLoading(false);
        setGpsError("Location access denied. Pick a city or type any city name below.");
      },
      { timeout: 8000 }
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:py-10">
      {/* Partner referral banner */}
      {partner && (
        <div className="mb-5 flex items-center justify-between rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm text-teal-900">
          <div>
            <span className="font-semibold">Welcome, {partner.name} guest!</span>{" "}
            <span className="text-teal-700">
              Your stay recommends CarePass for verified local doctors.
            </span>
          </div>
          <span className="shrink-0 rounded-full bg-teal-600 px-2.5 py-0.5 text-[11px] font-semibold text-white">
            Verified Stay
          </span>
        </div>
      )}

      {/* Hero */}
      <div className="mb-6">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600 shadow-xs mb-3">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          Fixed upfront costs • Verified English-speaking doctors
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          Sick in an unfamiliar city? Find a trusted doctor in 2 minutes.
        </h1>
        <p className="mt-2 text-sm sm:text-base text-slate-600">
          No tourist-trap pricing. No language barriers. Lock your consultation fee upfront and get an itemized receipt for travel insurance.
        </p>
      </div>

      {/* 3-Tap Triage Form */}
      <form
        onSubmit={handleFindDoctors}
        className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-5"
      >
        {/* Step 1: City or Live GPS */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
              1. Where are you right now?
            </label>
            <button
              type="button"
              onClick={handleUseGps}
              disabled={gpsLoading}
              className="rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-1 text-[11px] font-semibold text-teal-800 hover:bg-teal-100 transition-colors cursor-pointer disabled:opacity-60"
            >
              {gpsLoading ? "Locating..." : "Use My Live GPS"}
            </button>
          </div>
          {gpsError && (
            <p className="mb-2 text-xs text-rose-600">{gpsError}</p>
          )}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {CITIES.map((c) => {
              const active = !customCity.trim() && city === c;
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => {
                    setCity(c);
                    setCustomCity("");
                  }}
                  className={`rounded-xl border px-3 py-2.5 text-sm font-medium transition-all ${
                    active
                      ? "border-teal-600 bg-teal-50 text-teal-800 ring-1 ring-teal-600"
                      : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                  }`}
                >
                  {c}
                </button>
              );
            })}
          </div>
          <input
            type="text"
            list="popular-cities"
            value={customCity}
            onChange={(e) => setCustomCity(e.target.value)}
            placeholder="Or search any city/town (e.g. New Delhi, Udaipur, Manali, Mumbai)..."
            className="mt-2.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none"
          />
          <datalist id="popular-cities">
            <option value="New Delhi" />
            <option value="Mumbai" />
            <option value="Bengaluru" />
            <option value="Udaipur" />
            <option value="Manali" />
            <option value="Varanasi" />
            <option value="Kochi" />
            <option value="Hyderabad" />
            <option value="Chennai" />
            <option value="Kolkata" />
            <option value="Pune" />
          </datalist>
        </div>

        {/* Step 2: Symptom */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
            2. What do you need help with?
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {SYMPTOMS.map((s) => {
              const active = symptom === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSymptom(s.id)}
                  className={`flex flex-col items-start rounded-xl border px-3.5 py-2.5 text-left transition-all ${
                    active
                      ? "border-teal-600 bg-teal-50 text-teal-900 ring-1 ring-teal-600"
                      : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                  }`}
                >
                  <span className="text-sm font-semibold">{s.label}</span>
                  <span className="text-xs text-slate-500">{s.hint}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 3: Language */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
            3. Preferred doctor language
          </label>
          <div className="flex flex-wrap gap-2">
            {LANGUAGES.map((lang) => {
              const active = language === lang;
              return (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setLanguage(lang)}
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all ${
                    active
                      ? "border-teal-600 bg-teal-600 text-white"
                      : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {lang}
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="submit"
          className="w-full rounded-xl bg-teal-600 px-5 py-3.5 text-sm font-semibold text-white shadow-sm hover:bg-teal-700 active:scale-[0.99] transition-all cursor-pointer"
        >
          Find Verified Doctors in {customCity.trim() || city} &rarr;
        </button>
      </form>

      {/* Trust Strip */}
      <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-sm font-semibold text-slate-900">1. Locked Upfront Cost</div>
          <p className="mt-1 text-xs text-slate-600">
            See exact consultation fees (₹500–₹600) and common treatment ranges before you walk in.
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-sm font-semibold text-slate-900">2. Warm WhatsApp Handoff</div>
          <p className="mt-1 text-xs text-slate-600">
            The clinic gets your symptom &amp; language info before you arrive—zero awkward explaining.
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-sm font-semibold text-slate-900">3. Insurance-Ready Bills</div>
          <p className="mt-1 text-xs text-slate-600">
            Every partner clinic issues itemized receipts with the doctor&apos;s medical reg number.
          </p>
        </div>
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-3xl p-6 text-sm text-slate-500">Loading CarePass...</div>}>
      <HomeTriageContent />
    </Suspense>
  );
}
