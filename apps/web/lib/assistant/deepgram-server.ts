const DEFAULT_STT_MODEL = "nova-2";
const DEFAULT_TTS_MODEL = "flux-yue-en";
const DEFAULT_TTS_SPEED = "1";
const DEFAULT_TTS_EXPRESSIVITY = "0";

export const MAX_AUDIO_BYTES = 12 * 1024 * 1024;
export const MAX_TTS_CHARS = 1000;

export interface DeepgramConfig {
  apiKey: string;
  sttModel: string;
  ttsModel: string;
  ttsSpeed: string;
  ttsExpressivity: string;
}

export function getDeepgramConfig(): DeepgramConfig {
  const rawKey = process.env.DEEPGRAM_API_KEY?.trim() ?? "";
  const apiKey = rawKey === "CHANGE_ME" ? "" : rawKey;
  return {
    apiKey,
    sttModel: process.env.DEEPGRAM_STT_MODEL?.trim() || DEFAULT_STT_MODEL,
    ttsModel: process.env.DEEPGRAM_TTS_MODEL?.trim() || DEFAULT_TTS_MODEL,
    ttsSpeed: process.env.DEEPGRAM_TTS_SPEED?.trim() || DEFAULT_TTS_SPEED,
    ttsExpressivity: process.env.DEEPGRAM_TTS_EXPRESSIVITY?.trim() || DEFAULT_TTS_EXPRESSIVITY,
  };
}

export function buildSpeakRequest(text: string, cfg: DeepgramConfig): { url: string; body: string } {
  const params = new URLSearchParams({ model: cfg.ttsModel });
  let endpoint = "https://api.deepgram.com/v1/speak";
  if (cfg.ttsModel.startsWith("flux-")) {
    endpoint = "https://api.deepgram.com/v2/speak";
    params.set("speed", cfg.ttsSpeed);
    params.set("expressivity", cfg.ttsExpressivity);
  } else {
    params.set("encoding", "mp3");
  }
  return {
    url: `${endpoint}?${params.toString()}`,
    body: JSON.stringify({ text: text.slice(0, MAX_TTS_CHARS) }),
  };
}
