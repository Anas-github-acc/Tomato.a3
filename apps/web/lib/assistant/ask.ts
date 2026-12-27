import { API_BASE } from "@/lib/api/fetch";

// The homepage voice assistant is public: no auth token, no order context.
// Speech (capabilities/STT/TTS) runs on the Next.js server directly against Deepgram,
// while Q&A (/api/assistant/ask) talks to the Go API backend.

export interface AssistantCapabilities {
  voice: boolean;
}

async function errorMessage(res: Response): Promise<string> {
  try {
    const data = (await res.json()) as { error?: { message?: string }; message?: string };
    return data.error?.message ?? data.message ?? `Request failed (${res.status})`;
  } catch {
    return `Request failed (${res.status})`;
  }
}

export async function getCapabilities(): Promise<AssistantCapabilities> {
  try {
    const res = await fetch("/api/assistant/capabilities", { cache: "no-store" });
    if (!res.ok) return { voice: false };
    return (await res.json()) as AssistantCapabilities;
  } catch {
    return { voice: false };
  }
}

export async function askAssistant(question: string): Promise<string> {
  const res = await fetch(`${API_BASE}/api/assistant/ask`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question }),
  });
  if (!res.ok) throw new Error(await errorMessage(res));
  const data = (await res.json()) as { answer: string };
  return data.answer;
}

export async function transcribe(clip: Blob): Promise<string> {
  const res = await fetch("/api/assistant/stt", {
    method: "POST",
    headers: { "Content-Type": clip.type || "audio/webm" },
    body: clip,
  });
  if (!res.ok) throw new Error(await errorMessage(res));
  const data = (await res.json()) as { transcript: string };
  return data.transcript ?? "";
}

export async function synthesize(text: string): Promise<Blob> {
  const res = await fetch("/api/assistant/tts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
  });
  if (!res.ok) throw new Error(await errorMessage(res));
  return res.blob();
}
