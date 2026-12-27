import { NextResponse, type NextRequest } from "next/server";
import { buildSpeakRequest, getDeepgramConfig } from "@/lib/assistant/deepgram-server";

async function proxyDeepgramTTS(text: string) {
  const cfg = getDeepgramConfig();
  if (!cfg.apiKey) {
    return NextResponse.json(
      { error: { code: "AI_UNAVAILABLE", message: "Deepgram voice is not configured" } },
      { status: 503 },
    );
  }
  const trimmed = text.trim();
  if (!trimmed) {
    return NextResponse.json(
      { error: { code: "VALIDATION_FAILED", message: "text is required" } },
      { status: 400 },
    );
  }

  const { url, body } = buildSpeakRequest(trimmed, cfg);
  try {
    const dgRes = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Token ${cfg.apiKey}`,
        "Content-Type": "application/json",
      },
      body,
      signal: AbortSignal.timeout(30_000),
    });

    if (!dgRes.ok || !dgRes.body) {
      return NextResponse.json(
        { error: { code: "AI_UPSTREAM", message: "The speech service is unavailable" } },
        { status: 502 },
      );
    }

    // Stream Deepgram's MP3 response straight through so playback starts on first byte.
    return new NextResponse(dgRes.body, {
      status: 200,
      headers: {
        "Content-Type": dgRes.headers.get("content-type") || "audio/mpeg",
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return NextResponse.json(
      { error: { code: "AI_UPSTREAM", message: "The speech service is unavailable" } },
      { status: 502 },
    );
  }
}

export async function GET(req: NextRequest) {
  const text = req.nextUrl.searchParams.get("text") ?? "";
  return proxyDeepgramTTS(text);
}

export async function POST(req: NextRequest) {
  let text = "";
  try {
    const data = (await req.json()) as { text?: unknown };
    if (typeof data.text === "string") text = data.text;
  } catch {
    // Handled as validation error inside proxyDeepgramTTS.
  }
  return proxyDeepgramTTS(text);
}
