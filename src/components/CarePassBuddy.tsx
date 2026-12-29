"use client";

import { useState } from "react";
import Link from "next/link";

interface ChatMessage {
  role: "user" | "assistant";
  text: string;
  urgent?: boolean;
}

const TRANSLATOR_LANGS = [
  "Hindi / Hinglish",
  "Odia",
  "Telugu",
  "Arabic",
  "German",
  "French",
  "Spanish",
];

const QUICK_PHRASES = [
  { label: "Stomach pain", text: "Pet mein dard hai subah se" },
  { label: "High fever", text: "Bukhar aur thand lag rahi hai" },
  { label: "Drug allergy", text: "I have a medication allergy" },
  { label: "Doctor: Take ORS", text: "Please drink ORS and take tablets twice a day", isDoctor: true },
];

export function CarePassBuddy() {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"chat" | "translate">("chat");

  // Chat state
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      text: "Hi! I'm CarePass Buddy. Describe your symptoms in English, Hinglish, Odia, Telugu, Arabic, or German—I'll guide you or help you translate for the doctor.",
    },
  ]);

  // Translator state
  const [patientLang, setPatientLang] = useState("Odia");
  const [direction, setDirection] = useState<"to-doctor" | "to-patient">("to-doctor");
  const [sourceText, setSourceText] = useState("");
  const [translatedText, setTranslatedText] = useState("");
  const [translating, setTranslating] = useState(false);

  async function handleSendChat(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || sending) return;

    setMessages((prev) => [...prev, { role: "user", text: trimmed }]);
    setInput("");
    setSending(true);

    try {
      const res = await fetch("/api/buddy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "triage", message: trimmed }),
      });
      const data = (await res.json()) as { reply?: string; urgent?: boolean };
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: data.reply || "Sorry, I couldn't process that right now.",
          urgent: data.urgent,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: "Network error—if this is urgent, please call 112 or 108.",
        },
      ]);
    } finally {
      setSending(false);
    }
  }

  async function runTranslate(textToTranslate: string, dir = direction) {
    if (!textToTranslate.trim()) return;
    setTranslating(true);
    try {
      const fromLang = dir === "to-doctor" ? patientLang : "English";
      const toLang = dir === "to-doctor" ? "English" : patientLang;
      const res = await fetch("/api/buddy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "translate",
          text: textToTranslate,
          fromLang,
          toLang,
        }),
      });
      const data = (await res.json()) as { translated?: string };
      setTranslatedText(data.translated || "");
    } catch {
      setTranslatedText("Translation unavailable right now.");
    } finally {
      setTranslating(false);
    }
  }

  return (
    <>
      {/* Floating launcher button */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="no-print fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-full bg-teal-600 px-4 py-3 text-xs font-semibold text-white shadow-lg hover:bg-teal-700 transition-all cursor-pointer"
      >
        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/20 text-[11px] font-bold">
          AI
        </span>
        {open ? "Close Buddy" : "CarePass Buddy & Translator"}
      </button>

      {/* Drawer */}
      {open && (
        <div className="no-print fixed bottom-20 right-4 left-4 sm:left-auto sm:w-96 z-50 rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden flex flex-col max-h-[75vh]">
          {/* Header + Tabs */}
          <div className="bg-slate-900 px-4 py-3 text-white">
            <div className="flex items-center justify-between">
              <div className="text-sm font-bold">CarePass Buddy</div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="text-xs text-slate-300 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>
            <div className="mt-2.5 grid grid-cols-2 gap-1.5 rounded-lg bg-slate-800 p-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setTab("chat")}
                className={`rounded-md py-1.5 transition-colors cursor-pointer ${
                  tab === "chat"
                    ? "bg-teal-600 text-white"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                AI Triage Chat
              </button>
              <button
                type="button"
                onClick={() => setTab("translate")}
                className={`rounded-md py-1.5 transition-colors cursor-pointer ${
                  tab === "translate"
                    ? "bg-teal-600 text-white"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                2-Way Translator
              </button>
            </div>
          </div>

          {tab === "chat" ? (
            <>
              <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5 bg-slate-50">
                {messages.map((m, idx) => (
                  <div
                    key={idx}
                    className={`rounded-xl px-3 py-2 text-xs leading-relaxed ${
                      m.role === "user"
                        ? "ml-8 bg-teal-600 text-white"
                        : m.urgent
                        ? "mr-4 bg-red-50 border border-red-200 text-red-900 font-medium"
                        : "mr-4 bg-white border border-slate-200 text-slate-800"
                    }`}
                  >
                    {m.text}
                  </div>
                ))}
                {sending && (
                  <div className="mr-4 rounded-xl bg-white border border-slate-200 px-3 py-2 text-xs text-slate-400">
                    Thinking...
                  </div>
                )}
              </div>

              <div className="border-t border-slate-200 bg-white px-3 py-2 flex items-center justify-between text-[11px]">
                <Link
                  href="/book/video-triage"
                  onClick={() => setOpen(false)}
                  className="font-semibold text-indigo-600 hover:underline"
                >
                  Need a doctor? 10-Min Video Triage (₹299) &rarr;
                </Link>
              </div>

              <form
                onSubmit={handleSendChat}
                className="border-t border-slate-200 bg-white p-2.5 flex gap-2"
              >
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Type symptoms in any language..."
                  className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={sending}
                  className="rounded-xl bg-teal-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-700 cursor-pointer disabled:opacity-60"
                >
                  Send
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-slate-50 text-xs">
              <div className="flex items-center justify-between gap-2">
                <select
                  value={patientLang}
                  onChange={(e) => setPatientLang(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-semibold text-slate-800"
                >
                  {TRANSLATOR_LANGS.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() =>
                    setDirection((d) =>
                      d === "to-doctor" ? "to-patient" : "to-doctor"
                    )
                  }
                  className="rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-1.5 font-semibold text-teal-800 cursor-pointer"
                >
                  {direction === "to-doctor"
                    ? `${patientLang} → English (Doctor)`
                    : `English (Doctor) → ${patientLang}`}
                </button>
              </div>

              {/* Quick phrase chips */}
              <div className="flex flex-wrap gap-1.5">
                {QUICK_PHRASES.map((q) => (
                  <button
                    key={q.label}
                    type="button"
                    onClick={() => {
                      const nextDir = q.isDoctor ? "to-patient" : "to-doctor";
                      setDirection(nextDir);
                      setSourceText(q.text);
                      runTranslate(q.text, nextDir);
                    }}
                    className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    {q.label}
                  </button>
                ))}
              </div>

              <textarea
                rows={3}
                value={sourceText}
                onChange={(e) => setSourceText(e.target.value)}
                placeholder={
                  direction === "to-doctor"
                    ? `Patient types in ${patientLang}...`
                    : "Doctor types instructions in English..."
                }
                className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
              />

              <button
                type="button"
                onClick={() => runTranslate(sourceText)}
                disabled={translating}
                className="w-full rounded-xl bg-teal-600 py-2 font-semibold text-white hover:bg-teal-700 cursor-pointer disabled:opacity-60"
              >
                {translating ? "Translating..." : "Translate Now"}
              </button>

              {translatedText && (
                <div className="rounded-xl border border-teal-200 bg-teal-50 p-3 text-slate-900">
                  <div className="text-[10px] font-bold uppercase text-teal-800 mb-1">
                    {direction === "to-doctor"
                      ? "Show this to the Doctor (English)"
                      : `For Patient (${patientLang})`}
                  </div>
                  <div className="text-sm font-medium leading-snug">
                    {translatedText}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </>
  );
}
