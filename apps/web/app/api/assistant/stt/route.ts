import { NextResponse, type NextRequest } from "next/server";
import { getDeepgramConfig, MAX_AUDIO_BYTES } from "@/lib/assistant/deepgram-server";

export async function POST(req: NextRequest) {
  const cfg = getDeepgramConfig();
  if (!cfg.apiKey) {
    return NextResponse.json(
      { error: { code: "AI_UNAVAILABLE", message: "Deepgram voice is not configured" } },
      { status: 503 },
    );
  }

  const audio = await req.arrayBuffer();
  if (audio.byteLength === 0) {
    return NextResponse.json(
      { error: { code: "VALIDATION_FAILED", message: "Request body must contain audio" } },
      { status: 400 },
    );
  }
  if (audio.byteLength > MAX_AUDIO_BYTES) {
    return NextResponse.json(
      { error: { code: "AUDIO_TOO_LARGE", message: "The audio clip is too large" } },
      { status: 413 },
    );
  }

  const params = new URLSearchParams({
    model: cfg.sttModel,
    smart_format: "true",
    punctuate: "true",
  });

  try {
    const dgRes = await fetch(`https://api.deepgram.com/v1/listen?${params.toString()}`, {
      method: "POST",
      headers: {
        Authorization: `Token ${cfg.apiKey}`,
        "Content-Type": req.headers.get("content-type") || "audio/webm",
      },
      body: audio,
      signal: AbortSignal.timeout(30_000),
    });

    if (!dgRes.ok) {
      return NextResponse.json(
        { error: { code: "AI_UPSTREAM", message: "The speech service is unavailable" } },
        { status: 502 },
      );
    }

    const out = (await dgRes.json()) as {
      results?: { channels?: Array<{ alternatives?: Array<{ transcript?: string }> }> };
    };
    const transcript = (out.results?.channels?.[0]?.alternatives?.[0]?.transcript ?? "").trim();
    return NextResponse.json({ transcript });
  } catch {
    return NextResponse.json(
      { error: { code: "AI_UPSTREAM", message: "The speech service is unavailable" } },
      { status: 502 },
    );
  }
}
