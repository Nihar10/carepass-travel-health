import type { Metadata } from "next";
import "./globals.css";
import { TopShell } from "@/components/TopShell";
import { CarePassBuddy } from "@/components/CarePassBuddy";

export const metadata: Metadata = {
  title: "CarePass — Verified Doctors & Fixed Prices for Travelers",
  description:
    "Find verified English-speaking doctors with locked upfront prices and insurance-ready receipts in unfamiliar cities.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <body
        suppressHydrationWarning
        className="min-h-full flex flex-col bg-slate-50 text-slate-900 font-sans"
      >
        <TopShell />
        <main className="flex-1">{children}</main>
        <CarePassBuddy />
        <footer className="border-t border-slate-200 bg-white py-5 text-center text-xs text-slate-500">
          CarePass is a healthcare navigation &amp; verified booking platform. Partner doctors carry clinical responsibility.
        </footer>
      </body>
    </html>
  );
}
