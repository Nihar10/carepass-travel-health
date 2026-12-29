"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

interface BuddyAction {
  label: string;
  href: string;
}

interface ChatMessage {
  role: "user" | "assistant" | "agent";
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
  const [humanMode, setHumanMode] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      text: "Hi! I'm CarePass Buddy. Ask me anything:\n• How to find a verified doctor & locked fees\n• What to do for your symptoms\n• Or connect directly to a real human agent",
      actions: [{ label: "Find Clinics Near Me", href: "/clinics" }],
    },
  ]);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open]);

  // Poll /api/support when connected to a Live Human Agent
  useEffect(() => {
    if (!humanMode || !open) return;
    const interval = setInterval(async () => {
      try {
        const res = await fetch("/api/support?threadId=support-live");
        const data = (await res.json()) as {
          messages?: Array<{ sender: "user" | "agent"; text: string }>;
        };
        const agentMsgs = (data.messages || []).filter((m) => m.sender === "agent");
        if (agentMsgs.length > 0) {
          setMessages((prev) => {
            const existingAgentTexts = new Set(
              prev.filter((p) => p.role === "agent").map((p) => p.text)
            );
            const newOnes = agentMsgs
              .filter((m) => !existingAgentTexts.has(m.text))
              .map((m) => ({ role: "agent" as const, text: m.text }));
            return newOnes.length > 0 ? [...prev, ...newOnes] : prev;
          });
        }
      } catch {
        // Ignore poll hiccup
      }
    }, 2000);
    return () => clearInterval(interval);
  }, [humanMode, open]);

  if (!mounted) return null;

  function switchToHumanMode() {
    if (humanMode) return;
    setHumanMode(true);
    setMessages((prev) => [
      ...prev,
      {
        role: "agent",
        text: "Connected to CarePass Live Support.\n• Type your message below—our backend coordinator in Operator View (/admin) can reply directly here.\n• Or use WhatsApp / Call if you prefer.",
      },
    ]);
  }

  async function sendMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    setMessages((prev) => [...prev, { role: "user", text: trimmed }]);
    setInput("");
    setSending(true);

    if (humanMode) {
      try {
        await fetch("/api/support", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            threadId: "support-live",
            sender: "user",
            text: trimmed,
          }),
        });
      } finally {
        setSending(false);
      }
      return;
    }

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
          text: "Network error—if this is urgent, please call 112/108 or connect to our human support below.",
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
          {humanMode ? "24/7" : "AI"}
        </span>
        {open ? "Close Buddy" : "Need Help? Ask Buddy"}
      </button>

      {/* Interactive Assistant Drawer */}
      {open && (
        <div className="no-print fixed bottom-20 right-4 left-4 sm:left-auto sm:w-96 z-50 rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden flex flex-col h-[76vh] max-h-[600px]">
          {/* Header */}
          <div className="shrink-0 bg-slate-900 px-4 py-3 text-white flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold">CarePass Buddy</span>
                {humanMode && (
                  <span className="rounded-full bg-emerald-500/20 border border-emerald-400/40 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                    Live Human Mode
                  </span>
                )}
              </div>
              <div className="text-[11px] text-slate-300">
                {humanMode
                  ? "Connected to CarePass Coordinator"
                  : "Interactive Guide • Human Backup"}
              </div>
            </div>
            <div className="flex items-center gap-2">
              {humanMode ? (
                <button
                  type="button"
                  onClick={() => setHumanMode(false)}
                  className="rounded-md bg-slate-800 px-2 py-1 text-[10px] font-semibold text-slate-200 hover:bg-slate-700 cursor-pointer"
                >
                  Back to AI
                </button>
              ) : (
                <button
                  type="button"
                  onClick={switchToHumanMode}
                  className="rounded-md bg-amber-500/20 border border-amber-400/40 px-2 py-1 text-[10px] font-semibold text-amber-200 hover:bg-amber-500/30 cursor-pointer"
                >
                  Live Human
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="text-xs text-slate-300 hover:text-white cursor-pointer px-1"
              >
                ✕
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-3 bg-slate-50">
            {messages.map((m, idx) => (
              <div key={idx} className="space-y-1.5">
                {m.role === "agent" && (
                  <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                    CarePass Human Agent
                  </div>
                )}
                <div
                  className={`rounded-xl px-3 py-2.5 text-xs leading-relaxed whitespace-pre-line ${
                    m.role === "user"
                      ? "ml-8 bg-teal-600 text-white"
                      : m.role === "agent"
                      ? "mr-4 bg-emerald-50 border border-emerald-200 text-emerald-950"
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
                {m.escalateToHuman && !humanMode && (
                  <div className="mr-4 rounded-xl border border-amber-200 bg-amber-50 p-2.5 text-[11px] text-amber-950 space-y-2">
                    <div className="font-semibold">Connect with a real human:</div>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={switchToHumanMode}
                        className="rounded-md bg-teal-600 px-2.5 py-1 font-semibold text-white hover:bg-teal-700 cursor-pointer"
                      >
                        Live Agent Chat Here
                      </button>
                      <a
                        href="https://wa.me/919820000999?text=Hi%20CarePass%20Support%2C%20I%20need%20help%20finding%20a%20doctor."
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-md bg-emerald-600 px-2.5 py-1 font-semibold text-white hover:bg-emerald-700"
                      >
                        WhatsApp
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
                {humanMode ? "Sending to support team..." : "Checking CarePass..."}
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Starter Chips (wrap cleanly, never clipped!) */}
          {!humanMode && (
            <div className="shrink-0 border-t border-slate-200 bg-white px-3 py-2 flex flex-wrap gap-1.5">
              {STARTER_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => sendMessage(prompt)}
                  className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  {prompt}
                </button>
              ))}
            </div>
          )}

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="shrink-0 border-t border-slate-200 bg-white p-2.5 flex gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                humanMode
                  ? "Message CarePass Support..."
                  : "Ask anything or describe symptoms..."
              }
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
