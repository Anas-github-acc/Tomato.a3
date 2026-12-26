"use client";

import { useEffect, useRef, useState } from "react";
import { Send, Sparkles, X } from "lucide-react";
import type { OrderSnapshot } from "@/lib/types/order";

interface Props {
  open: boolean;
  onClose: () => void;
  order: OrderSnapshot;
}

interface Msg {
  role: "user" | "assistant";
  text: string;
  tools?: string[];
}

const SUGGESTIONS = [
  "Where is my order?",
  "Can I change the delivery address?",
  "The rider is late — what's happening?",
];

export function SupportSheet({ open, onClose, order }: Props) {
  const [messages, setMessages] = useState<Msg[]>([
    {
      role: "assistant",
      text:
        "Hi, I'm looking at your order in real time. What can I help with?",
      tools: [`orders.get(${order.id})`],
    },
  ]);
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, pending]);

  const ask = (text: string) => {
    if (!text.trim()) return;
    setMessages((m) => [...m, { role: "user", text }]);
    setDraft("");
    setPending(true);
    // Local reply simulator — real wiring calls /api/support/ask later.
    setTimeout(() => {
      setMessages((m) => [...m, draftReply(text, order)]);
      setPending(false);
    }, 900);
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
            <span className="rounded border border-border px-1.5 py-[1px] font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
              grounded
            </span>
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
          {messages.map((m, i) => (
            <MessageBubble key={i} msg={m} />
          ))}
          {pending && <TypingDots />}
          <div ref={endRef} />
        </div>

        {messages.length <= 1 && (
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
        {msg.tools && msg.tools.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {msg.tools.map((t) => (
              <span
                key={t}
                className="inline-flex items-center gap-1 rounded border border-border bg-background/40 px-1.5 py-[2px] font-mono text-[10px] text-muted-foreground"
              >
                <span className="h-1 w-1 rounded-full bg-warm" />
                {t}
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

function draftReply(text: string, order: OrderSnapshot): Msg {
  const lower = text.toLowerCase();
  const mins = Math.floor(order.etaSeconds / 60);
  if (lower.includes("where")) {
    return {
      role: "assistant",
      text: `Your rider ${order.rider.name} is currently on the way and about ${mins} minutes from ${order.customer.address}. The order is in state "${order.status}".`,
      tools: [`orders.get(${order.id})`, `riders.location(${order.rider.id})`],
    };
  }
  if (lower.includes("address") || lower.includes("change")) {
    return {
      role: "assistant",
      text: `Delivery is already ${order.status === "on_the_way" || order.status === "arriving" ? "in transit" : "being prepared"}. I can only change the address if the rider hasn't picked up yet — this one has, so I'll ask them to call you.`,
      tools: [`orders.get(${order.id})`, `orders.updatable(${order.id})`],
    };
  }
  if (lower.includes("late") || lower.includes("delay")) {
    return {
      role: "assistant",
      text: `I checked the dispatch log — the restaurant took 4 min longer than average to prepare. Current ETA is ${mins} min and the rider is on the fastest route.`,
      tools: [`orders.timeline(${order.id})`, `dispatch.diagnostics(${order.id})`],
    };
  }
  return {
    role: "assistant",
    text: `I've read the latest state of order #${order.id}. For account or payment questions I'll hand off to a human — want me to do that?`,
    tools: [`orders.get(${order.id})`],
  };
}
