export interface BookingRecord {
  id: string;
  bookingType: "clinic" | "video-triage";
  clinicId: string;
  clinicName: string;
  doctorName: string;
  regNumber: string;
  city: string;
  area: string;
  whatsappNumber: string;
  mapsUrl: string;
  partnerSlug?: string;
  partnerName?: string;
  patientName: string;
  patientWhatsapp: string;
  stayName: string;
  timeSlot: string;
  symptomLabel: string;
  preferredLanguage: string;
  lockedConsultFee: number;
  platformFee: number;
  createdAt: string;
}

const STORAGE_KEY = "carepass_bookings_v1";

export function saveBooking(booking: BookingRecord): void {
  if (typeof window === "undefined") return;
  const existing = getBookings();
  const updated = [booking, ...existing.filter((b) => b.id !== booking.id)];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
}

export function getBookings(): BookingRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as BookingRecord[];
  } catch {
    return [];
  }
}

export function getBookingById(id: string): BookingRecord | undefined {
  return getBookings().find((b) => b.id === id);
}
