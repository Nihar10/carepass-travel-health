"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { BookingRecord, getBookingById } from "@/lib/bookings";

function BookingPassContent() {
  const params = useParams<{ id: string }>();
  const [booking, setBooking] = useState<BookingRecord | undefined>(undefined);
  const [loaded, setLoaded] = useState(false);
  const [showReceipt, setShowReceipt] = useState(false);

  useEffect(() => {
    setBooking(getBookingById(params.id));
    setLoaded(true);
  }, [params.id]);

  if (!loaded) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-10 text-sm text-slate-500">
        Loading your CarePass...
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-10">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center">
          <h1 className="text-lg font-bold text-slate-900">Booking Pass not found</h1>
          <p className="mt-1 text-xs text-slate-500">
            This prototype stores passes in your browser&apos;s local storage.
          </p>
          <Link
            href="/"
            className="mt-4 inline-block rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white"
          >
            Start a new search
          </Link>
        </div>
      </div>
    );
  }

  const clinicMsg = encodeURIComponent(
    `Hi ${booking.clinicName}, I have CarePass ${booking.id} (${booking.patientName}, ${booking.symptomLabel}, ${booking.preferredLanguage}). Arriving ${booking.timeSlot}. Locked fee: ₹${booking.lockedConsultFee}.`
  );
  const whatsappLink = `https://wa.me/${booking.whatsappNumber}?text=${clinicMsg}`;

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 space-y-5">
      {/* Status Banner */}
      <div className="no-print flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-emerald-900">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-600 text-white text-xs">
            ✓
          </span>
          Price Pass Confirmed &amp; Clinic Notified
        </div>
        <span className="font-mono text-xs font-bold">{booking.id}</span>
      </div>

      {/* Digital Price Pass Card */}
      <div className="rounded-2xl border-2 border-teal-600 bg-white p-5 shadow-sm">
        <div className="flex items-start justify-between border-b border-slate-200 pb-4">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
              CarePass Verified Price Pass
            </div>
            <h1 className="mt-0.5 text-xl font-bold text-slate-900">
              {booking.clinicName}
            </h1>
            <p className="text-xs text-slate-600">
              {booking.doctorName} &bull; Reg #{booking.regNumber}
            </p>
          </div>
          <div className="text-right">
            <div className="text-[11px] font-semibold uppercase text-slate-500">
              Locked Consult Fee
            </div>
            <div className="text-2xl font-extrabold text-teal-700">
              ₹{booking.lockedConsultFee}
            </div>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
          <div>
            <span className="text-slate-400 block">Patient</span>
            <span className="font-semibold text-slate-900">{booking.patientName}</span>
          </div>
          <div>
            <span className="text-slate-400 block">Time Slot</span>
            <span className="font-semibold text-slate-900">{booking.timeSlot}</span>
          </div>
          <div>
            <span className="text-slate-400 block">Symptom / Language</span>
            <span className="font-semibold text-slate-900">
              {booking.symptomLabel} ({booking.preferredLanguage})
            </span>
          </div>
          <div>
            <span className="text-slate-400 block">Location</span>
            <span className="font-semibold text-slate-900">
              {booking.area}, {booking.city}
            </span>
          </div>
        </div>

        {booking.partnerName && (
          <div className="mt-4 rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 text-xs text-slate-600">
            Stay Referral: <strong>{booking.partnerName}</strong>
          </div>
        )}

        {/* Primary Action Buttons */}
        <div className="no-print mt-5 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {booking.bookingType === "clinic" && (
            <a
              href={booking.mapsUrl}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-center rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 transition-colors"
            >
              Open Directions in Google Maps
            </a>
          )}
          <a
            href={whatsappLink}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-center rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors"
          >
            Message Clinic on WhatsApp
          </a>
        </div>
      </div>

      {/* Warm Handoff Preview */}
      <div className="no-print rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="text-sm font-bold text-slate-900">
          Automated Warm Handoff (Sent via WhatsApp)
        </h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Both you and the clinic receive this message automatically so there are zero surprises at the desk.
        </p>

        <div className="mt-3 space-y-2.5 text-xs">
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-emerald-950">
            <div className="font-semibold text-emerald-800 mb-1">
              To Clinic ({booking.clinicName}):
            </div>
            &ldquo;New Verified Traveler Booking ({booking.id}): {booking.patientName} | Symptom:{" "}
            {booking.symptomLabel} | Language: {booking.preferredLanguage} | Slot: {booking.timeSlot} |
            Locked Fee: ₹{booking.lockedConsultFee}. Please issue an itemized receipt with Reg #.&rdquo;
          </div>
        </div>
      </div>

      {/* Insurance Receipt Section */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="no-print flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Travel Insurance Claim Receipt
            </h2>
            <p className="text-xs text-slate-500">
              Itemized format with medical registration number for reimbursement.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowReceipt((v) => !v)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            {showReceipt ? "Hide Receipt" : "Preview Receipt"}
          </button>
        </div>

        {showReceipt && (
          <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-xs space-y-2">
            <div className="flex justify-between font-bold text-slate-900 text-sm">
              <span>{booking.clinicName}</span>
              <span>RECEIPT #{booking.id}</span>
            </div>
            <div className="text-slate-600">
              Doctor: {booking.doctorName} | Medical Reg: {booking.regNumber}
            </div>
            <div className="border-t border-slate-200 pt-2 flex justify-between">
              <span>CarePass Priority Booking Fee</span>
              <span className="font-mono">₹{booking.platformFee}.00</span>
            </div>
            <div className="flex justify-between">
              <span>Medical Consultation ({booking.symptomLabel})</span>
              <span className="font-mono">
                ₹{booking.bookingType === "video-triage" ? 0 : booking.lockedConsultFee}.00
              </span>
            </div>
            <div className="border-t border-slate-200 pt-2 flex justify-between font-bold text-slate-900">
              <span>Total</span>
              <span className="font-mono">
                ₹
                {booking.bookingType === "video-triage"
                  ? booking.platformFee
                  : booking.platformFee + booking.lockedConsultFee}
                .00
              </span>
            </div>
            <div className="no-print pt-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
              >
                Print / Save as PDF
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function BookingPassPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-2xl px-4 py-10 text-sm text-slate-500">Loading your CarePass...</div>}>
      <BookingPassContent />
    </Suspense>
  );
}
