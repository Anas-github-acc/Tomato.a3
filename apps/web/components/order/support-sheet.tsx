"use client";

import { useEffect, useRef, useState } from "react";
import { Send, Sparkles, X } from "lucide-react";
import { STATUS_LABELS, type OrderSnapshot } from "@/lib/types/order";
import { ApiError } from "@/lib/api/fetch";
import { useSession } from "@/lib/auth/hooks";
import { askSupport, type SupportSource } from "@/lib/support/ask";

interface Props {
  open: boolean;
  onClose: () => void;
  order: OrderSnapshot;
}

interface Msg {
  role: "user" | "assistant";
  text: string;
  sources?: SupportSource[];
}

const SUGGESTIONS = [
  "Where is my order?",
  "How long until it arrives?",
  "Why is my order late?",
];

export function SupportSheet({ open, onClose, order }: Props) {
  const { user } = useSession();
  const isDemo = order.id === "demo" || !user;
  const [messages, setMessages] = useState<Msg[]>([]);
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, pending]);

  const ask = async (text: string) => {
    if (!text.trim() || pending) return;
    setMessages((m) => [...m, { role: "user", text }]);
    setDraft("");
    setPending(true);
    if (isDemo) {
      // Demo replies, built only from the order shown on screen.
      setTimeout(() => {
        setMessages((m) => [...m, draftReply(text, order)]);
        setPending(false);
      }, 900);
      return;
    }
    let reply: Msg;
    try {
      const res = await askSupport(order.id, text);
      reply = { role: "assistant", text: res.answer, sources: res.sources };
    } catch (err) {
      reply = { role: "assistant", text: errorText(err) };
    }
    setMessages((m) => [...m, reply]);
    setPending(false);
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50">
      {/* Backdrop */}
      <button
        type="button"
        onClick={onClose}
        className="absolute inset-0 bg-background/70 backdrop-blur-sm"
        aria-label="Close support"
      />

      {/* Sheet */}
      <div className="absolute inset-y-0 right-0 flex w-full max-w-md flex-col border-l border-border bg-card shadow-2xl">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-foreground" />
            <span className="text-sm font-medium">Support · AI</span>
            {isDemo && (
              <span className="rounded border border-border px-1.5 py-[1px] font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                demo
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-border text-muted-foreground hover:text-foreground hover:border-border-strong transition"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto px-5 py-5">
          <MessageBubble
            msg={{
              role: "assistant",
              text: isDemo
                ? "Hi! This is a demo helper for your sample order. What would you like to know?"
                : "Hi! Ask me anything about this order.",
            }}
          />
          {messages.map((m, i) => (
            <MessageBubble key={i} msg={m} />
          ))}
          {pending && <TypingDots />}
          <div ref={endRef} />
        </div>

        {messages.length === 0 && (
          <div className="flex flex-wrap gap-2 border-t border-border px-5 py-3">
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => ask(s)}
                className="rounded-full border border-border bg-background/50 px-3 py-1 text-xs text-muted-foreground transition hover:border-border-strong hover:text-foreground"
              >
                {s}
              </button>
            ))}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            ask(draft);
          }}
          className="flex items-center gap-2 border-t border-border px-5 py-4"
        >
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={1000}
            placeholder="Ask about this order…"
            className="flex-1 rounded-lg border border-border bg-background/50 px-3 py-2 text-sm placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none"
          />
          <button
            type="submit"
            disabled={!draft.trim() || pending}
            className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground transition disabled:opacity-40"
            aria-label="Send"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
}

function MessageBubble({ msg }: { msg: Msg }) {
  if (msg.role === "user") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] rounded-lg rounded-br-sm bg-primary px-3 py-2 text-sm text-primary-foreground">
          {msg.text}
        </div>
      </div>
    );
  }
  return (
    <div className="flex justify-start">
      <div className="max-w-[85%] space-y-2">
        <div className="rounded-lg rounded-bl-sm border border-border bg-background/60 px-3 py-2 text-sm text-foreground">
          {msg.text}
        </div>
        {msg.sources && msg.sources.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
              Sources
            </span>
            {msg.sources.map((s, i) => (
              <span
                key={i}
                className="rounded border border-border px-1.5 py-[1px] font-mono text-[10px] text-muted-foreground"
              >
                {s.tool}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function TypingDots() {
  return (
    <div className="flex items-center gap-1 px-3 py-2">
      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.3s]" />
      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.15s]" />
      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground" />
    </div>
  );
}

function errorText(err: unknown): string {
  if (!(err instanceof ApiError)) return "Could not reach the server. Try again.";
  switch (err.status) {
    case 429:
      return "The AI is busy — give it a few seconds.";
    case 503:
      return "AI support is temporarily unavailable.";
    case 502:
      return "The AI service returned an error.";
    case 403:
    case 404:
      return "I can't look up this order.";
    default:
      return err.message;
  }
}

function draftReply(text: string, order: OrderSnapshot): Msg {
  const lower = text.toLowerCase();
  const mins = Math.floor(order.etaSeconds / 60);
  const status = STATUS_LABELS[order.status].toLowerCase();
  if (lower.includes("where")) {
    return { role: "assistant", text: `Your order is "${status}". ${order.rider.name} is about ${mins} minutes from ${order.customer.address}.` };
  }
  if (lower.includes("address") || lower.includes("change")) {
    return { role: "assistant", text: "This demo can't change a delivery address. Your order stays as shown on the map." };
  }
  if (lower.includes("late") || lower.includes("delay")) {
    return { role: "assistant", text: `Sorry for the wait. Your order is "${status}" with about ${mins} minutes to go. This demo doesn't know why it's running late.` };
  }
  return { role: "assistant", text: `Here's what I know: order #${order.id} is "${status}". This demo can't help with payments or account questions.` };
}
