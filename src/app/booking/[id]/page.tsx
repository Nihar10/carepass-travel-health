"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { BookingRecord, getBookingById } from "@/lib/bookings";

interface DoctorChatMsg {
  sender: "patient" | "doctor";
  displayText: string;
}

const CHAT_LANGS = [
  "English",
  "Hindi / Hinglish",
  "Odia",
  "Telugu",
  "Arabic",
  "German",
  "French",
];

function BookingPassContent() {
  const params = useParams<{ id: string }>();
  const [booking, setBooking] = useState<BookingRecord | undefined>(undefined);
  const [loaded, setLoaded] = useState(false);
  const [showReceipt, setShowReceipt] = useState(false);

  // Invisible auto-translating Doctor Chat state
  const [patientLang, setPatientLang] = useState("English");
  const [chatInput, setChatInput] = useState("");
  const [chatSending, setChatSending] = useState(false);
  const [chatMessages, setChatMessages] = useState<DoctorChatMsg[]>([]);

  useEffect(() => {
    const found = getBookingById(params.id);
    setBooking(found);
    if (found) {
      const initialLang =
        found.preferredLanguage === "Hindi"
          ? "Hindi / Hinglish"
          : found.preferredLanguage || "English";
      setPatientLang(initialLang);
      setChatMessages([
        {
          sender: "doctor",
          displayText: `Hello ${found.patientName}, I'm ${found.doctorName}. Your slot (${found.timeSlot}) is confirmed. Feel free to message me here in your own language before you arrive.`,
        },
      ]);
    }
    setLoaded(true);
  }, [params.id]);

  async function handleSendDoctorChat(e: React.FormEvent) {
    e.preventDefault();
    const text = chatInput.trim();
    if (!text || chatSending || !booking) return;

    setChatMessages((prev) => [...prev, { sender: "patient", displayText: text }]);
    setChatInput("");
    setChatSending(true);

    try {
      // 1. Get contextual Doctor reply (with invisible 2-way translation in background)
      const res = await fetch("/api/buddy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "doctor-reply",
          message: text,
          fromLang: patientLang,
          doctorName: booking.doctorName,
          lockedFee: booking.lockedConsultFee,
          symptomLabel: booking.symptomLabel,
        }),
      });
      const data = (await res.json()) as {
        patientInEnglish?: string;
        doctorForPatient?: string;
      };

      // Also log translated English message to /api/support so Operator/Clinic can see it in /admin
      fetch("/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          threadId: `booking-${booking.id}`,
          sender: "user",
          text: `[${patientLang} → EN]: ${data.patientInEnglish || text}`,
        }),
      }).catch(() => {});

      setChatMessages((prev) => [
        ...prev,
        {
          sender: "doctor",
          displayText:
            data.doctorForPatient ||
            "Received—we are expecting you at reception.",
        },
      ]);
    } catch {
      setChatMessages((prev) => [
        ...prev,
        {
          sender: "doctor",
          displayText: "Received—we are expecting you at reception.",
        },
      ]);
    } finally {
      setChatSending(false);
    }
  }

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

      {/* Direct Chat with Doctor (Invisible Auto-Translation in Background) */}
      <div className="no-print rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs">
        <div className="bg-slate-900 px-5 py-3.5 text-white flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold">
              Chat with {booking.doctorName}
            </h2>
            <p className="text-[11px] text-slate-300">
              Write in your own language—delivered seamlessly to the doctor.
            </p>
          </div>
          <select
            value={patientLang}
            onChange={(e) => setPatientLang(e.target.value)}
            aria-label="Your chat language"
            className="rounded-lg bg-slate-800 border border-slate-700 px-2.5 py-1.5 text-xs font-semibold text-white"
          >
            {CHAT_LANGS.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </div>

        <div className="p-4 space-y-2.5 bg-slate-50 max-h-64 overflow-y-auto">
          {chatMessages.map((msg, i) => (
            <div
              key={i}
              className={`rounded-xl px-3.5 py-2.5 text-xs leading-relaxed ${
                msg.sender === "patient"
                  ? "ml-10 bg-teal-600 text-white"
                  : "mr-10 bg-white border border-slate-200 text-slate-800"
              }`}
            >
              {msg.displayText}
            </div>
          ))}
          {chatSending && (
            <div className="mr-10 rounded-xl bg-white border border-slate-200 px-3.5 py-2 text-xs text-slate-400">
              Doctor is typing...
            </div>
          )}
        </div>

        <form
          onSubmit={handleSendDoctorChat}
          className="border-t border-slate-200 bg-white p-3 flex gap-2"
        >
          <input
            type="text"
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            placeholder={`Message doctor in ${patientLang}...`}
            className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            disabled={chatSending}
            className="rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700 cursor-pointer disabled:opacity-60"
          >
            Send
          </button>
        </form>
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
