import { NextResponse, connection } from "next/server";
import { getDeepgramConfig } from "@/lib/assistant/deepgram-server";

export async function GET() {
  await connection();
  const { apiKey } = getDeepgramConfig();
  return NextResponse.json({ voice: apiKey.length > 0 });
}
