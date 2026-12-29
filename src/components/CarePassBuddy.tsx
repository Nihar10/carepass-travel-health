"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface BuddyAction {
  label: string;
  href: string;
}

interface ChatMessage {
  role: "user" | "assistant";
  text: string;
  urgent?: boolean;
  actions?: BuddyAction[];
  escalateToHuman?: boolean;
}

const STARTER_PROMPTS = [
  "How does CarePass work?",
  "I have stomach pain",
  "Clinics in Goa",
  "Talk to a human",
];

export function CarePassBuddy() {
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      text: "Hi! I'm CarePass Buddy. Ask me anything—how to find a doctor, check fixed prices, or what to do for your symptoms. If I can't solve it, you can reach a real human anytime.",
      actions: [{ label: "Find Clinics Near Me", href: "/clinics" }],
    },
  ]);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  async function sendMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    setMessages((prev) => [...prev, { role: "user", text: trimmed }]);
    setInput("");
    setSending(true);

    try {
      const res = await fetch("/api/buddy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "triage",
          message: trimmed,
          pathname: typeof window !== "undefined" ? window.location.pathname : "/",
        }),
      });
      const data = (await res.json()) as {
        reply?: string;
        urgent?: boolean;
        actions?: BuddyAction[];
        escalateToHuman?: boolean;
      };
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: data.reply || "Sorry, I couldn't process that right now.",
          urgent: data.urgent,
          actions: data.actions,
          escalateToHuman: data.escalateToHuman,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: "Network error—if this is urgent, please call 112/108 or reach our human support below.",
          escalateToHuman: true,
        },
      ]);
    } finally {
      setSending(false);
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
        {open ? "Close Buddy" : "Need Help? Ask Buddy"}
      </button>

      {/* Interactive Assistant Drawer */}
      {open && (
        <div className="no-print fixed bottom-20 right-4 left-4 sm:left-auto sm:w-96 z-50 rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden flex flex-col max-h-[75vh]">
          {/* Header */}
          <div className="bg-slate-900 px-4 py-3 text-white flex items-center justify-between">
            <div>
              <div className="text-sm font-bold">CarePass Buddy</div>
              <div className="text-[11px] text-slate-300">
                Interactive Guide &bull; Human Backup
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-xs text-slate-300 hover:text-white cursor-pointer"
            >
              ✕
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-slate-50">
            {messages.map((m, idx) => (
              <div key={idx} className="space-y-1.5">
                <div
                  className={`rounded-xl px-3 py-2.5 text-xs leading-relaxed ${
                    m.role === "user"
                      ? "ml-8 bg-teal-600 text-white"
                      : m.urgent
                      ? "mr-4 bg-red-50 border border-red-200 text-red-900 font-medium"
                      : "mr-4 bg-white border border-slate-200 text-slate-800"
                  }`}
                >
                  {m.text}
                </div>

                {/* Clickable Site Actions */}
                {m.actions && m.actions.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mr-4">
                    {m.actions.map((act) => (
                      <Link
                        key={act.href + act.label}
                        href={act.href}
                        onClick={() => setOpen(false)}
                        className="rounded-lg bg-teal-50 border border-teal-200 px-2.5 py-1 text-[11px] font-semibold text-teal-800 hover:bg-teal-100"
                      >
                        {act.label} &rarr;
                      </Link>
                    ))}
                  </div>
                )}

                {/* Human Escalation Card */}
                {m.escalateToHuman && (
                  <div className="mr-4 rounded-xl border border-amber-200 bg-amber-50 p-2.5 text-[11px] text-amber-950 flex items-center justify-between gap-2">
                    <span>Prefer a real person?</span>
                    <div className="flex gap-1.5 shrink-0">
                      <a
                        href="https://wa.me/919820000999?text=Hi%20CarePass%20Support%2C%20I%20need%20help%20finding%20a%20doctor."
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-md bg-emerald-600 px-2.5 py-1 font-semibold text-white hover:bg-emerald-700"
                      >
                        WhatsApp Human
                      </a>
                      <a
                        href="tel:+919820000999"
                        className="rounded-md bg-slate-900 px-2.5 py-1 font-semibold text-white hover:bg-slate-800"
                      >
                        Call
                      </a>
                    </div>
                  </div>
                )}
              </div>
            ))}
            {sending && (
              <div className="mr-4 rounded-xl bg-white border border-slate-200 px-3 py-2 text-xs text-slate-400">
                Checking CarePass...
              </div>
            )}
          </div>

          {/* Quick Starter Chips */}
          <div className="border-t border-slate-200 bg-white px-3 py-2 flex gap-1.5 overflow-x-auto">
            {STARTER_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => sendMessage(prompt)}
                className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="border-t border-slate-200 bg-white p-2.5 flex gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask anything or describe symptoms..."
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
        </div>
      )}
    </>
  );
}
