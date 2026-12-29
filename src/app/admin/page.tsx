"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CLINICS, PARTNERS } from "@/lib/data";
import { BookingRecord, getBookings } from "@/lib/bookings";

export default function AdminPage() {
  const [bookings, setBookings] = useState<BookingRecord[]>([]);

  useEffect(() => {
    setBookings(getBookings());
  }, []);

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">
          CarePass Operator Dashboard
        </h1>
        <p className="text-xs text-slate-600">
          Manage verified clinics, test Hostel/Hotel QR referral links, and view live bookings.
        </p>
      </div>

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
          Verified Clinic Supply ({CLINICS.length})
        </h2>
        <div className="space-y-2">
          {CLINICS.map((c) => (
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
