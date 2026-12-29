import Link from "next/link";

export function TopShell() {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      {/* Red-flag safety banner */}
      <div className="bg-red-600 px-4 py-1.5 text-center text-xs font-medium text-white">
        Emergency? Chest pain, severe bleeding, or trouble breathing:{" "}
        <a href="tel:112" className="underline font-semibold">
          Call 112
        </a>{" "}
        or{" "}
        <a href="tel:108" className="underline font-semibold">
          108 (Ambulance)
        </a>
      </div>

      {/* Main Nav */}
      <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
        <Link href="/" className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-600 text-white font-bold text-sm shadow-sm">
            C+
          </span>
          <div>
            <span className="text-base font-bold tracking-tight text-slate-900">
              CarePass
            </span>
            <span className="ml-1.5 hidden sm:inline-block rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-medium text-teal-700 border border-teal-200">
              Travel Health
            </span>
          </div>
        </Link>

        <nav className="flex items-center gap-3 text-xs font-medium">
          <Link
            href="/clinics?city=Goa&symptom=stomach&lang=English"
            className="text-slate-600 hover:text-teal-700 transition-colors"
          >
            Browse Clinics
          </Link>
          <Link
            href="/admin"
            className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-slate-700 hover:bg-slate-100 transition-colors"
          >
            Operator View
          </Link>
        </nav>
      </div>
    </header>
  );
}
