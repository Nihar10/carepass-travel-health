"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import {
  Clinic,
  SYMPTOMS,
  SymptomCategory,
  findClinicById,
  findPartnerBySlug,
} from "@/lib/data";
import { findAnyClinicByIdClient } from "@/lib/customClinics";
import { BookingRecord, saveBooking } from "@/lib/bookings";

function BookContent() {
  const params = useParams<{ clinicId: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();

  const clinicId = params.clinicId;
  const isVideo = clinicId === "video-triage";
  const clinic: Clinic | undefined = isVideo
    ? undefined
    : findAnyClinicByIdClient(clinicId) ?? findClinicById(clinicId);

  const city = searchParams.get("city") || clinic?.city || "Goa";
  const symptomId = (searchParams.get("symptom") as SymptomCategory) || "stomach";
  const lang = searchParams.get("lang") || "English";
  const refSlug = searchParams.get("ref") || "";
  const partner = findPartnerBySlug(refSlug);

  const symptomLabel =
    SYMPTOMS.find((s) => s.id === symptomId)?.label ?? "General Consultation";

  const [patientName, setPatientName] = useState("");
  const [patientWhatsapp, setPatientWhatsapp] = useState("");
  const [stayName, setStayName] = useState(partner?.name ?? "");
  const [timeSlot, setTimeSlot] = useState("ASAP (Within 45 mins)");

  if (!isVideo && !clinic) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-10">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center">
          <h1 className="text-lg font-bold text-slate-900">Clinic not found</h1>
          <Link
            href="/clinics"
            className="mt-3 inline-block text-sm font-medium text-teal-700 underline"
          >
            Back to clinics
          </Link>
        </div>
      </div>
    );
  }

  const platformFee = isVideo ? 299 : 199;
  const lockedConsultFee = isVideo ? 299 : clinic!.consultFeeDay;

  function handleConfirm(e: React.FormEvent) {
    e.preventDefault();
    const id = `CP-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;

    const record: BookingRecord = {
      id,
      bookingType: isVideo ? "video-triage" : "clinic",
      clinicId,
      clinicName: isVideo ? "CarePass 24/7 Tele-Triage" : clinic!.name,
      doctorName: isVideo ? "On-Call English GP" : clinic!.doctorName,
      regNumber: isVideo ? "NMC-TELE-2026" : clinic!.regNumber,
      city,
      area: isVideo ? "Video Call (WhatsApp / Meet)" : clinic!.area,
      whatsappNumber: isVideo ? "919820000999" : clinic!.whatsappNumber,
      mapsUrl: isVideo ? "https://maps.google.com" : clinic!.mapsUrl,
      partnerSlug: partner?.slug,
      partnerName: partner?.name,
      patientName: patientName.trim() || "Traveler Guest",
      patientWhatsapp: patientWhatsapp.trim() || "+91 98000 00000",
      stayName: stayName.trim() || "Local Stay",
      timeSlot,
      symptomLabel,
      preferredLanguage: lang,
      lockedConsultFee,
      platformFee,
      createdAt: new Date().toISOString(),
    };

    saveBooking(record);
    router.push(`/booking/${id}`);
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-6">
      <Link
        href={`/clinics?city=${encodeURIComponent(city)}&symptom=${symptomId}&lang=${encodeURIComponent(lang)}${refSlug ? `&ref=${refSlug}` : ""}`}
        className="text-xs font-medium text-teal-700 hover:underline"
      >
        &larr; Back to verified options
      </Link>

      <h1 className="mt-3 text-xl font-bold text-slate-900">
        {isVideo ? "Book 10-Min Video Triage" : "Lock Your Price & Reserve Slot"}
      </h1>
      <p className="mt-1 text-xs text-slate-600">
        Your details are sent directly to the doctor so you don&apos;t have to explain everything twice.
      </p>

      {/* Summary Card */}
      <div className="mt-5 rounded-2xl border border-teal-200 bg-teal-50/70 p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-sm font-bold text-slate-900">
              {isVideo ? "10-Min Video Triage (English GP)" : clinic!.name}
            </div>
            <div className="text-xs text-slate-600">
              {isVideo
                ? "Instant WhatsApp / Video advice + prescription if needed"
                : `${clinic!.doctorName} • ${clinic!.area}, ${clinic!.city}`}
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5 text-[11px]">
              <span className="rounded bg-white px-2 py-0.5 font-medium text-slate-700 border border-slate-200">
                Symptom: {symptomLabel}
              </span>
              <span className="rounded bg-white px-2 py-0.5 font-medium text-slate-700 border border-slate-200">
                Language: {lang}
              </span>
            </div>
          </div>
          <div className="text-right shrink-0">
            <div className="text-[11px] font-semibold uppercase text-teal-800">
              {isVideo ? "Total Fee" : "Pay Now (Pass)"}
            </div>
            <div className="text-xl font-bold text-slate-900">₹{platformFee}</div>
            {!isVideo && (
              <div className="text-[11px] text-slate-600">
                Consult at desk: ₹{lockedConsultFee} fixed
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Patient Details Form */}
      <form
        onSubmit={handleConfirm}
        className="mt-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4"
      >
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Your Full Name
          </label>
          <input
            type="text"
            required
            placeholder="e.g. Alex Rivera"
            value={patientName}
            onChange={(e) => setPatientName(e.target.value)}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            WhatsApp Number (for Price Pass &amp; Maps pin)
          </label>
          <input
            type="tel"
            required
            placeholder="e.g. +91 98765 43210 or +44 7700 900123"
            value={patientWhatsapp}
            onChange={(e) => setPatientWhatsapp(e.target.value)}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Hotel / Hostel Name (Optional)
            </label>
            <input
              type="text"
              placeholder="e.g. Zostel Anjuna"
              value={stayName}
              onChange={(e) => setStayName(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Preferred Time
            </label>
            <select
              value={timeSlot}
              onChange={(e) => setTimeSlot(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
            >
              <option>ASAP (Within 45 mins)</option>
              <option>Today — Afternoon (2 PM – 5 PM)</option>
              <option>Today — Evening (5 PM – 9 PM)</option>
              <option>Tomorrow — Morning (9 AM – 12 PM)</option>
            </select>
          </div>
        </div>

        <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs text-slate-600">
          <strong>MVP Prototype Note:</strong> Clicking confirm simulates Razorpay UPI/Card checkout and generates your live Price Pass + Warm Handoff WhatsApp messages.
        </div>

        <button
          type="submit"
          className="w-full rounded-xl bg-teal-600 px-5 py-3.5 text-sm font-semibold text-white shadow-sm hover:bg-teal-700 transition-colors cursor-pointer"
        >
          Pay ₹{platformFee} &amp; Generate Price Pass &rarr;
        </button>
      </form>
    </div>
  );
}

export default function BookPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-2xl p-6 text-sm text-slate-500">Loading booking...</div>}>
      <BookContent />
    </Suspense>
  );
}
