"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CLINICS, Clinic, PARTNERS } from "@/lib/data";
import { BookingRecord, getBookings } from "@/lib/bookings";
import { getAllClinicsClient, saveCustomClinic } from "@/lib/customClinics";
import type { NearbyFacility } from "@/app/api/nearby/route";

export default function AdminPage() {
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [allClinics, setAllClinics] = useState<Clinic[]>(CLINICS);

  // Import & Verify tool state
  const [importCity, setImportCity] = useState("Delhi");
  const [osmList, setOsmList] = useState<NearbyFacility[]>([]);
  const [fetchingOsm, setFetchingOsm] = useState(false);
  const [selectedFac, setSelectedFac] = useState<NearbyFacility | null>(null);
  const [doctorName, setDoctorName] = useState("Dr. A. Sharma, MBBS, MD");
  const [regNumber, setRegNumber] = useState("DMC-2018-09412");
  const [dayFee, setDayFee] = useState("600");
  const [nightFee, setNightFee] = useState("1000");
  const [savedMsg, setSavedMsg] = useState("");

  useEffect(() => {
    setBookings(getBookings());
    setAllClinics(getAllClinicsClient());
  }, []);

  async function handleFetchOsm(e: React.FormEvent) {
    e.preventDefault();
    if (!importCity.trim()) return;
    setFetchingOsm(true);
    setSavedMsg("");
    try {
      const res = await fetch(
        `/api/nearby?city=${encodeURIComponent(importCity.trim())}`
      );
      const data = (await res.json()) as { facilities?: NearbyFacility[] };
      setOsmList(data.facilities || []);
    } catch {
      setOsmList([]);
    } finally {
      setFetchingOsm(false);
    }
  }

  function handleVerifyPromote(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedFac) return;

    const newClinic: Clinic = {
      id: `verified-${selectedFac.id}`,
      name: selectedFac.name,
      doctorName: doctorName.trim() || "Duty Physician, MBBS",
      regNumber: regNumber.trim() || "NMC-VERIFIED",
      city: importCity.trim(),
      area: selectedFac.address || importCity.trim(),
      distanceKm: selectedFac.distanceKm,
      languages: ["English", "Hindi"],
      specialties: ["stomach", "fever", "injury", "prescription"],
      consultFeeDay: parseInt(dayFee, 10) || 600,
      consultFeeNight: parseInt(nightFee, 10) || 1000,
      acceptsUpi: true,
      acceptsCard: true,
      insuranceReceiptReady: true,
      is24x7: true,
      openHours: selectedFac.openingHours || "Open 24 Hours",
      waitTimeMins: 15,
      whatsappNumber:
        (selectedFac.phone || "919820000101").replace(/[^0-9]/g, "") ||
        "919820000101",
      mapsUrl: selectedFac.mapsUrl,
      priceItems: [
        { serviceName: "IV Hydration / Stabilization", minPrice: 800, maxPrice: 1200 },
        { serviceName: "Basic Blood Panel (CBC)", minPrice: 450, maxPrice: 650 },
      ],
    };

    saveCustomClinic(newClinic);
    setAllClinics(getAllClinicsClient());
    setSavedMsg(
      `Verified "${newClinic.name}" in ${newClinic.city}! It now appears in Tier 1 on /clinics.`
    );
    setSelectedFac(null);
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">
          CarePass Operator Dashboard
        </h1>
        <p className="text-xs text-slate-600">
          Promote real OpenStreetMap hospitals to CarePass Verified, test Hostel/Hotel QR links, and view live bookings.
        </p>
      </div>

      {/* Import & Verify Real Hospitals Tool */}
      <section className="rounded-2xl border border-teal-200 bg-white p-5 space-y-4">
        <div>
          <h2 className="text-sm font-bold text-slate-900">
            Verify &amp; Promote Real Hospitals (OSM &rarr; Tier 1)
          </h2>
          <p className="text-xs text-slate-500">
            Pull real hospitals for any city, then lock their doctor details &amp; consultation fee to promote them to Tier 1.
          </p>
        </div>

        <form onSubmit={handleFetchOsm} className="flex gap-2">
          <input
            type="text"
            value={importCity}
            onChange={(e) => setImportCity(e.target.value)}
            placeholder="Enter city (e.g. Delhi, Udaipur, Mumbai)..."
            className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            disabled={fetchingOsm}
            className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer disabled:opacity-60"
          >
            {fetchingOsm ? "Fetching..." : "Fetch Real Hospitals"}
          </button>
        </form>

        {savedMsg && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-900 flex items-center justify-between gap-2">
            <span>{savedMsg}</span>
            <Link
              href={`/clinics?city=${encodeURIComponent(importCity)}`}
              className="shrink-0 font-bold underline"
            >
              View in /clinics &rarr;
            </Link>
          </div>
        )}

        {selectedFac && (
          <form
            onSubmit={handleVerifyPromote}
            className="rounded-xl border border-teal-300 bg-teal-50/60 p-4 space-y-3 text-xs"
          >
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-900">
                Verifying: {selectedFac.name}
              </span>
              <button
                type="button"
                onClick={() => setSelectedFac(null)}
                className="text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                Cancel
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                value={doctorName}
                onChange={(e) => setDoctorName(e.target.value)}
                placeholder="Doctor Name & Qualification"
                className="rounded-lg border border-slate-200 bg-white px-3 py-2"
              />
              <input
                type="text"
                value={regNumber}
                onChange={(e) => setRegNumber(e.target.value)}
                placeholder="Medical Reg #"
                className="rounded-lg border border-slate-200 bg-white px-3 py-2"
              />
              <input
                type="number"
                value={dayFee}
                onChange={(e) => setDayFee(e.target.value)}
                placeholder="Day Consult Fee (₹)"
                className="rounded-lg border border-slate-200 bg-white px-3 py-2"
              />
              <input
                type="number"
                value={nightFee}
                onChange={(e) => setNightFee(e.target.value)}
                placeholder="Night Consult Fee (₹)"
                className="rounded-lg border border-slate-200 bg-white px-3 py-2"
              />
            </div>
            <button
              type="submit"
              className="rounded-xl bg-teal-600 px-4 py-2 font-semibold text-white hover:bg-teal-700 cursor-pointer"
            >
              Confirm &amp; Promote to CarePass Verified
            </button>
          </form>
        )}

        {osmList.length > 0 && (
          <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1">
            {osmList.slice(0, 8).map((fac) => (
              <div
                key={fac.id}
                className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-xs"
              >
                <div>
                  <span className="font-semibold text-slate-900">{fac.name}</span>
                  <span className="ml-2 text-slate-500">
                    ({fac.distanceKm} km • {fac.type})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedFac(fac)}
                  className="rounded-md bg-teal-50 border border-teal-200 px-2.5 py-1 font-semibold text-teal-800 hover:bg-teal-100 cursor-pointer"
                >
                  Verify &amp; Price
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Live Bookings */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="text-sm font-bold text-slate-900 mb-3">
          Recent Bookings ({bookings.length})
        </h2>
        {bookings.length === 0 ? (
          <p className="text-xs text-slate-500">
            No bookings yet in this browser.{" "}
            <Link href="/" className="text-teal-700 underline font-medium">
              Create a test booking
            </Link>{" "}
            to see it appear here.
          </p>
        ) : (
          <div className="space-y-2.5">
            {bookings.map((b) => (
              <div
                key={b.id}
                className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs"
              >
                <div>
                  <div className="font-bold text-slate-900">
                    {b.id} &bull; {b.patientName} &rarr; {b.clinicName}
                  </div>
                  <div className="text-slate-600">
                    {b.symptomLabel} ({b.preferredLanguage}) &bull; {b.timeSlot}
                    {b.partnerName ? ` • Ref: ${b.partnerName}` : ""}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono font-bold text-teal-700">
                    ₹{b.platformFee}
                  </span>
                  <Link
                    href={`/booking/${b.id}`}
                    className="rounded-lg bg-white border border-slate-200 px-2.5 py-1 font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    View Pass
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Hostel / Hotel QR Partners */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="text-sm font-bold text-slate-900 mb-1">
          Hostel &amp; Hotel QR Partners ({PARTNERS.length})
        </h2>
        <p className="text-xs text-slate-500 mb-3">
          Click any link below to simulate a traveler scanning the QR standee at that property&apos;s reception.
        </p>
        <div className="space-y-2">
          {PARTNERS.map((p) => (
            <div
              key={p.id}
              className="flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs"
            >
              <div>
                <div className="font-semibold text-slate-900">{p.name}</div>
                <div className="text-slate-500">
                  {p.city} &bull; ₹{p.commissionFlat}/booking affiliate
                </div>
              </div>
              <Link
                href={`/?ref=${p.slug}`}
                className="rounded-lg bg-teal-50 border border-teal-200 px-3 py-1.5 font-semibold text-teal-800 hover:bg-teal-100"
              >
                Test ?ref={p.slug}
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* Verified Clinics */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="text-sm font-bold text-slate-900 mb-3">
          Verified Clinic Supply ({allClinics.length})
        </h2>
        <div className="space-y-2">
          {allClinics.map((c) => (
            <div
              key={c.id}
              className="flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs"
            >
              <div>
                <div className="font-semibold text-slate-900">{c.name}</div>
                <div className="text-slate-500">
                  {c.city} ({c.area}) &bull; {c.doctorName} &bull; Reg #{c.regNumber}
                </div>
              </div>
              <div className="text-right font-mono font-semibold text-slate-800">
                ₹{c.consultFeeDay} / ₹{c.consultFeeNight}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
