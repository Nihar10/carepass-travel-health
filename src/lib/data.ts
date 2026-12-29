export type SymptomCategory =
  | "stomach"
  | "fever"
  | "injury"
  | "dental"
  | "prescription";

export interface PriceItem {
  serviceName: string;
  minPrice: number;
  maxPrice: number;
}

export interface Clinic {
  id: string;
  name: string;
  doctorName: string;
  regNumber: string;
  city: string;
  area: string;
  distanceKm: number;
  languages: string[];
  specialties: SymptomCategory[];
  consultFeeDay: number;
  consultFeeNight: number;
  acceptsUpi: boolean;
  acceptsCard: boolean;
  insuranceReceiptReady: boolean;
  is24x7: boolean;
  openHours: string;
  waitTimeMins: number;
  whatsappNumber: string;
  mapsUrl: string;
  priceItems: PriceItem[];
}

export interface Partner {
  id: string;
  name: string;
  slug: string;
  city: string;
  commissionFlat: number;
}

export const CITIES = ["Goa", "Rishikesh", "Jaipur", "Pondicherry"] as const;

export const SYMPTOMS: { id: SymptomCategory; label: string; hint: string }[] = [
  { id: "stomach", label: "Stomach / Food Poisoning", hint: "Nausea, cramps, dehydration" },
  { id: "fever", label: "Fever & Flu", hint: "High temp, chills, body ache" },
  { id: "injury", label: "Injury / Sprain", hint: "Scooter scrape, cuts, sprains" },
  { id: "dental", label: "Dental Pain", hint: "Toothache, swelling, broken tooth" },
  { id: "prescription", label: "Prescription Refill", hint: "Lost meds, asthma, regular Rx" },
];

export const LANGUAGES = ["English", "Hindi", "French", "Spanish", "German"] as const;

export const PARTNERS: Partner[] = [
  {
    id: "p-1",
    name: "Zostel Anjuna",
    slug: "zostel-anjuna",
    city: "Goa",
    commissionFlat: 75,
  },
  {
    id: "p-2",
    name: "The Hosteller Tapovan",
    slug: "hosteller-rishikesh",
    city: "Rishikesh",
    commissionFlat: 75,
  },
  {
    id: "p-3",
    name: "Moustache Hostel Jaipur",
    slug: "moustache-jaipur",
    city: "Jaipur",
    commissionFlat: 75,
  },
  {
    id: "p-4",
    name: "Promenade Boutique Stay",
    slug: "promenade-pondy",
    city: "Pondicherry",
    commissionFlat: 100,
  },
];

export const CLINICS: Clinic[] = [
  {
    id: "goa-anjuna-care",
    name: "Anjuna Coastal Urgent Care",
    doctorName: "Dr. Rohan Naik, MBBS, MD",
    regNumber: "GMC-2016-04821",
    city: "Goa",
    area: "Anjuna Beach Rd",
    distanceKm: 0.9,
    languages: ["English", "Hindi", "German"],
    specialties: ["stomach", "fever", "injury", "prescription"],
    consultFeeDay: 600,
    consultFeeNight: 1000,
    acceptsUpi: true,
    acceptsCard: true,
    insuranceReceiptReady: true,
    is24x7: true,
    openHours: "Open 24 Hours",
    waitTimeMins: 10,
    whatsappNumber: "919820000101",
    mapsUrl: "https://maps.google.com/?q=Anjuna+Beach+Goa",
    priceItems: [
      { serviceName: "IV Hydration + Anti-nausea Drip", minPrice: 900, maxPrice: 1200 },
      { serviceName: "Wound Cleaning & Dressing", minPrice: 400, maxPrice: 700 },
      { serviceName: "Basic Blood / CBC Panel", minPrice: 500, maxPrice: 650 },
    ],
  },
  {
    id: "goa-calangute-med",
    name: "Calangute Traveler Clinic",
    doctorName: "Dr. Maria D'Souza, MBBS",
    regNumber: "GMC-2014-03194",
    city: "Goa",
    area: "Calangute Circle",
    distanceKm: 2.4,
    languages: ["English", "Hindi", "French"],
    specialties: ["stomach", "fever", "prescription"],
    consultFeeDay: 500,
    consultFeeNight: 850,
    acceptsUpi: true,
    acceptsCard: true,
    insuranceReceiptReady: true,
    is24x7: false,
    openHours: "8:00 AM – 10:30 PM",
    waitTimeMins: 15,
    whatsappNumber: "919820000102",
    mapsUrl: "https://maps.google.com/?q=Calangute+Goa",
    priceItems: [
      { serviceName: "Traveler Stomach Recovery Kit", minPrice: 350, maxPrice: 500 },
      { serviceName: "Dengue / Malaria Rapid Test", minPrice: 600, maxPrice: 800 },
    ],
  },
  {
    id: "goa-mapusa-dental",
    name: "North Goa Dental & Ortho Care",
    doctorName: "Dr. Kabir Verma, BDS, MDS",
    regNumber: "GDC-2018-01182",
    city: "Goa",
    area: "Assagao Junction",
    distanceKm: 3.1,
    languages: ["English", "Hindi", "Spanish"],
    specialties: ["dental", "injury"],
    consultFeeDay: 500,
    consultFeeNight: 900,
    acceptsUpi: true,
    acceptsCard: true,
    insuranceReceiptReady: true,
    is24x7: false,
    openHours: "9:30 AM – 8:30 PM",
    waitTimeMins: 20,
    whatsappNumber: "919820000103",
    mapsUrl: "https://maps.google.com/?q=Assagao+Goa",
    priceItems: [
      { serviceName: "Digital Dental X-Ray", minPrice: 300, maxPrice: 400 },
      { serviceName: "Emergency Temporary Filling", minPrice: 800, maxPrice: 1200 },
    ],
  },
  {
    id: "rishikesh-tapovan-clinic",
    name: "Tapovan Himalayan Medical",
    doctorName: "Dr. Ananya Joshi, MBBS",
    regNumber: "UKMC-2017-02944",
    city: "Rishikesh",
    area: "Laxman Jhula Rd, Tapovan",
    distanceKm: 0.6,
    languages: ["English", "Hindi", "Spanish"],
    specialties: ["stomach", "fever", "injury", "prescription"],
    consultFeeDay: 500,
    consultFeeNight: 800,
    acceptsUpi: true,
    acceptsCard: true,
    insuranceReceiptReady: true,
    is24x7: true,
    openHours: "Open 24 Hours",
    waitTimeMins: 10,
    whatsappNumber: "919820000201",
    mapsUrl: "https://maps.google.com/?q=Tapovan+Rishikesh",
    priceItems: [
      { serviceName: "Electrolyte IV & Gastric Relief", minPrice: 750, maxPrice: 1000 },
      { serviceName: "Trekking Ankle Sprain Taping", minPrice: 450, maxPrice: 650 },
    ],
  },
  {
    id: "jaipur-cscheme-clinic",
    name: "Pink City Heritage Clinic",
    doctorName: "Dr. Vikram Rathore, MBBS, MD",
    regNumber: "RMC-2012-08712",
    city: "Jaipur",
    area: "C-Scheme, Ashok Marg",
    distanceKm: 1.4,
    languages: ["English", "Hindi", "French"],
    specialties: ["stomach", "fever", "injury", "dental", "prescription"],
    consultFeeDay: 600,
    consultFeeNight: 950,
    acceptsUpi: true,
    acceptsCard: true,
    insuranceReceiptReady: true,
    is24x7: false,
    openHours: "8:00 AM – 11:00 PM",
    waitTimeMins: 12,
    whatsappNumber: "919820000301",
    mapsUrl: "https://maps.google.com/?q=C+Scheme+Jaipur",
    priceItems: [
      { serviceName: "Dehydration IV & Consult Bundle", minPrice: 1100, maxPrice: 1400 },
      { serviceName: "Prescription Renewal & Pharmacy", minPrice: 250, maxPrice: 400 },
    ],
  },
  {
    id: "pondy-whitetown-clinic",
    name: "White Town Franco-Indian Care",
    doctorName: "Dr. Claire Sundaram, MBBS",
    regNumber: "TNMC-2015-05411",
    city: "Pondicherry",
    area: "Rue Suffren, White Town",
    distanceKm: 0.5,
    languages: ["English", "French", "Hindi"],
    specialties: ["stomach", "fever", "injury", "prescription"],
    consultFeeDay: 550,
    consultFeeNight: 900,
    acceptsUpi: true,
    acceptsCard: true,
    insuranceReceiptReady: true,
    is24x7: false,
    openHours: "8:30 AM – 9:30 PM",
    waitTimeMins: 10,
    whatsappNumber: "919820000401",
    mapsUrl: "https://maps.google.com/?q=White+Town+Pondicherry",
    priceItems: [
      { serviceName: "Sunstroke & Dehydration IV", minPrice: 800, maxPrice: 1100 },
      { serviceName: "Basic Lab Panel", minPrice: 450, maxPrice: 600 },
    ],
  },
];

export function findPartnerBySlug(slug?: string | null): Partner | undefined {
  if (!slug) return undefined;
  return PARTNERS.find((p) => p.slug === slug);
}

export function findClinicById(id: string): Clinic | undefined {
  return CLINICS.find((c) => c.id === id);
}
