import { NextRequest, NextResponse } from "next/server";

export interface LiveMessage {
  id: string;
  threadId: string; // e.g. "support-default" or booking ID "CP-XXXXX"
  sender: "user" | "agent";
  text: string;
  createdAt: string;
}

// In-memory store for prototype live human support & doctor replies
const THREADS = new Map<string, LiveMessage[]>();

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const threadId = searchParams.get("threadId");

  if (threadId) {
    return NextResponse.json({
      threadId,
      messages: THREADS.get(threadId) || [],
    });
  }

  // Return all active threads for Operator View (/admin)
  const all = Array.from(THREADS.entries()).map(([id, messages]) => ({
    threadId: id,
    messages,
    lastMessage: messages[messages.length - 1],
  }));

  return NextResponse.json({ threads: all });
}

export async function POST(req: NextRequest) {
  const body = (await req.json()) as {
    threadId?: string;
    sender?: "user" | "agent";
    text?: string;
  };

  const threadId = (body.threadId || "support-live").trim();
  const sender = body.sender || "user";
  const text = (body.text || "").trim();

  if (!text) {
    return NextResponse.json({ error: "Empty message" }, { status: 400 });
  }

  const existing = THREADS.get(threadId) || [];
  const msg: LiveMessage = {
    id: `m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    threadId,
    sender,
    text,
    createdAt: new Date().toISOString(),
  };

  THREADS.set(threadId, [...existing, msg]);
  return NextResponse.json({ message: msg, messages: THREADS.get(threadId) });
}
