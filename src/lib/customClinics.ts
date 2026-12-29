import { CLINICS, Clinic } from "./data";

const CUSTOM_CLINICS_KEY = "carepass_custom_clinics_v1";

export function getCustomClinics(): Clinic[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(CUSTOM_CLINICS_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as Clinic[];
  } catch {
    return [];
  }
}

export function saveCustomClinic(clinic: Clinic): void {
  if (typeof window === "undefined") return;
  const existing = getCustomClinics();
  const updated = [clinic, ...existing.filter((c) => c.id !== clinic.id)];
  localStorage.setItem(CUSTOM_CLINICS_KEY, JSON.stringify(updated));
}

export function getAllClinicsClient(): Clinic[] {
  return [...getCustomClinics(), ...CLINICS];
}

export function findAnyClinicByIdClient(id: string): Clinic | undefined {
  return getAllClinicsClient().find((c) => c.id === id);
}
