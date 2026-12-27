"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type FC,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { animate } from "animejs";
import { motion } from "motion/react";
import { MessageSquareText, Mic } from "lucide-react";
import { VoiceOrb, type VoiceOrbState } from "@/components/assistant/voice-orb";
import { AiMascotInput } from "@/components/ui/ai-mascot-input";
import { ThinkingIndicator } from "@/components/ui/thinking-indicator";
import { askAssistant, getCapabilities, synthesize, transcribe } from "@/lib/assistant/ask";

/* Minimal Web Speech API typings (not in the DOM lib). */
interface SRResult {
  readonly isFinal: boolean;
  readonly [index: number]: { readonly transcript: string };
}
interface SREvent {
  readonly resultIndex: number;
  readonly results: { readonly length: number; readonly [index: number]: SRResult };
}
interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  abort(): void;
  onstart: (() => void) | null;
  onresult: ((e: SREvent) => void) | null;
  onerror: ((e: { readonly error: string }) => void) | null;
  onend: (() => void) | null;
}
type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

type Mode = "idle" | "opening" | "open" | "closing";
type Phase = "listening" | "thinking" | "speaking";
type InputMode = "voice" | "text";
type ChatMessage = { role: "user" | "assistant"; text: string };
type Position = { x: number; y: number; s: number };

const ORB_PX = 224;
const SMALL_PX = 76;
const MARGIN_RIGHT = 72;
const MARGIN_BOTTOM = 52;
const SILENCE_MS = 5000;
const VAD_MIN_RMS = 0.03;
const VAD_SILENCE_MS = 5000;
const VAD_INTERIM_MS = 950;
const VAD_RECYCLE_MS = 4000;
const INTERRUPT_RMS = 0.02;
const INTERRUPT_MS = 1000;
const INTERRUPT_GAP_MS = 800;
// Connecting trace runs at 0.42 rev/s (~2.38s/round), so 6s is ~2.5 rounds.
const CONNECT_MS = 6000;
const IDLE_MS = 3000;
const JUMP_STAGE_1_MS = 10000;
const JUMP_STAGE_2_MS = 20000;
const JUMP_STAGE_3_MS = 30000;
const CENTER: Position = { x: 0, y: 0, s: 1 };

const PHASE_LABELS: Record<Phase, string> = {
  listening: "Listening",
  thinking: "Thinking",
  speaking: "Speaking",
};

const GREETING = "Hello! I am Lovely Tomato, here to assist you with anything about Tomato. Ha ha ha!";

const prefersReduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Slow start -> fast middle -> slow finish. */
const easeInOutQuint = (t: number) =>
  t < 0.5 ? 16 * t * t * t * t * t : 1 - Math.pow(-2 * t + 2, 5) / 2;

const easeOutSine = (t: number) => Math.sin((t * Math.PI) / 2);

const getSpeechRecognition = (): SpeechRecognitionCtor | null => {
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
};

const pickAudioMime = (): string => {
  if (typeof MediaRecorder === "undefined") return "";
  for (const type of ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"]) {
    if (MediaRecorder.isTypeSupported(type)) return type;
  }
  return "";
};

/** Where the stage sits when collapsed into the bottom-right corner. */
const cornerPosition = (stage: HTMLElement): Position => ({
  x: window.innerWidth / 2 - MARGIN_RIGHT - SMALL_PX / 2,
  y: window.innerHeight / 2 - MARGIN_BOTTOM - SMALL_PX / 2,
  s: SMALL_PX / stage.offsetHeight,
});

/** Reveals incoming listening transcript character by character without re-animating prior chars. */
const CharText: FC<{ text: string }> = ({ text }) => {
  const [shown, setShown] = useState(0);

  useEffect(() => {
    if (shown === text.length) return;
    const delay = shown > text.length ? 0 : 18;
    const timer = window.setTimeout(() => {
      setShown((prev) => (prev > text.length ? text.length : Math.min(text.length, prev + 1)));
    }, delay);
    return () => window.clearTimeout(timer);
  }, [text, shown]);

  const visible = text.slice(0, shown);
  const words: Array<{ word: string; start: number }> = [];
  let cursor = 0;
  for (const word of visible.split(" ")) {
    words.push({ word, start: cursor });
    cursor += word.length + 1;
  }

  return (
    <p className="text-foreground/80">
      {words.map(({ word, start }, wi) => (
        <span key={wi}>
          <span className="inline-block whitespace-nowrap">
            {Array.from(word).map((ch, ci) => (
              <span key={start + ci} className="char-in">
                {ch}
              </span>
            ))}
          </span>
          {wi < words.length - 1 ? " " : ""}
        </span>
      ))}
    </p>
  );
};

export const VoiceAssistant: FC = () => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const backdropRef = useRef<HTMLDivElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const scrollContentRef = useRef<HTMLDivElement | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const positionRef = useRef<Position>(CENTER);
  const glideRafRef = useRef<number>(0);

  // Audio plumbing
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const timeDataRef = useRef<Uint8Array<ArrayBuffer> | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const stopSpeakRef = useRef<(() => void) | null>(null);
  const voiceEnabledRef = useRef(false);
  const greetingBlobRef = useRef<Blob | null>(null);
  const greetingFetchRef = useRef<Promise<Blob | null> | null>(null);
  const warmedRef = useRef(false);

  // Speech recognition & MediaRecorder fallback
  const recRef = useRef<SpeechRecognitionLike | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const vadTimerRef = useRef<number | undefined>(undefined);
  const silenceRef = useRef<number | undefined>(undefined);
  const restartRef = useRef<number | undefined>(undefined);
  const transcriptRef = useRef("");
  const srDeliveredRef = useRef(false);
  const blockedRef = useRef(false);
  const srFailedRef = useRef(false);

  // Bumped on every open/close so late async work from an old session is dropped.
  const sessionRef = useRef(0);
  const modeRef = useRef<Mode>("idle");
  const phaseRef = useRef<Phase>("listening");
  const inputModeRef = useRef<InputMode>("voice");

  const [mode, setMode] = useState<Mode>("idle");
  const [phase, setPhase] = useState<Phase>("listening");
  const [inputMode, setInputMode] = useState<InputMode>("voice");
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [textPending, setTextPending] = useState(false);
  const [rest, setRest] = useState<"connecting" | "idle">("connecting");
  const [orbActive, setOrbActive] = useState(false);
  const [labelActive, setLabelActive] = useState(false);
  const [jumpLevel, setJumpLevel] = useState<0 | 1 | 2 | 3>(0);
  const [micReady, setMicReady] = useState(false);
  const [recNonce, setRecNonce] = useState(0);
  const [notice, setNotice] = useState("");
  const [transcript, setTranscript] = useState("");
  const [answer, setAnswer] = useState("");

  const goMode = useCallback((next: Mode) => {
    modeRef.current = next;
    setMode(next);
  }, []);

  const goPhase = useCallback((next: Phase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const checkVoice = useCallback(async (): Promise<boolean> => {
    if (voiceEnabledRef.current) return true;
    const caps = await getCapabilities();
    if (caps.voice) voiceEnabledRef.current = true;
    return caps.voice;
  }, []);

  const prefetchGreeting = useCallback(async (): Promise<Blob | null> => {
    if (greetingBlobRef.current) return greetingBlobRef.current;
    if (!(await checkVoice())) return null;
    greetingFetchRef.current ??= synthesize(GREETING)
      .then((blob) => {
        greetingBlobRef.current = blob;
        return blob;
      })
      .catch(() => {
        greetingFetchRef.current = null;
        return null;
      });
    return greetingFetchRef.current;
  }, [checkVoice]);

  /* -------------------- geometry and glide -------------------------- */
  const place = useCallback((p: Position) => {
    positionRef.current = p;
    const stage = stageRef.current;
    if (stage) {
      stage.style.transform = `translate3d(${p.x}px, ${p.y}px, 0) scale(${p.s})`;
    }
  }, []);

  const cancelGlide = useCallback(() => {
    if (glideRafRef.current) {
      cancelAnimationFrame(glideRafRef.current);
      glideRafRef.current = 0;
    }
  }, []);

  /**
   * Opening: quick little pop-up in place, then a bottom-curving glide that starts
   * slowly, accelerates fast through the arc, and settles slowly into the center.
   * Closing: retraces the same bottom curve smoothly back to the corner.
   */
  const glide = useCallback(
    (opening: boolean, onDone: () => void) => {
      const stage = stageRef.current;
      if (!stage) return;
      cancelGlide();
      const corner = cornerPosition(stage);
      const from = positionRef.current;
      const to = opening ? CENTER : corner;
      if (prefersReduced()) {
        place(to);
        onDone();
        return;
      }

      const control = { x: corner.x * 0.18, y: corner.y };
      const popMs = opening ? 160 : 0;
      const travelMs = opening ? 920 : 650;
      const popY = from.y - 12;
      const popS = from.s * 1.16;
      const start = performance.now();

      const step = (now: number) => {
        const elapsed = now - start;
        if (opening && elapsed < popMs) {
          const p = easeOutSine(elapsed / popMs);
          place({
            x: from.x,
            y: from.y + (popY - from.y) * p,
            s: from.s + (popS - from.s) * p,
          });
          glideRafRef.current = requestAnimationFrame(step);
          return;
        }

        const raw = Math.min(1, (elapsed - popMs) / travelMs);
        const t = easeInOutQuint(raw);
        const u = 1 - t;
        const arcFromY = opening ? popY : from.y;
        const arcFromS = opening ? popS : from.s;
        place({
          x: u * u * from.x + 2 * u * t * control.x + t * t * to.x,
          y: u * u * arcFromY + 2 * u * t * control.y + t * t * to.y,
          s: arcFromS + (to.s - arcFromS) * t,
        });

        if (raw < 1) {
          glideRafRef.current = requestAnimationFrame(step);
        } else {
          glideRafRef.current = 0;
          place(to);
          onDone();
        }
      };

      glideRafRef.current = requestAnimationFrame(step);
    },
    [cancelGlide, place],
  );

  useLayoutEffect(() => {
    const reposition = () => {
      const stage = stageRef.current;
      if (!stage || modeRef.current !== "idle") return;
      place(cornerPosition(stage));
      stage.style.opacity = "1";
    };
    reposition();
    window.addEventListener("resize", reposition);
    return () => window.removeEventListener("resize", reposition);
  }, [place]);

  const engaged = orbActive || labelActive;
  const effectiveJump: 0 | 1 | 2 | 3 = mode === "idle" && !engaged ? jumpLevel : 0;

  useEffect(() => {
    if (mode !== "idle" || effectiveJump > 0) return;
    const delay = rest === "connecting" ? CONNECT_MS : IDLE_MS;
    const timer = window.setTimeout(
      () => setRest((prev) => (prev === "connecting" ? "idle" : "connecting")),
      delay,
    );
    return () => window.clearTimeout(timer);
  }, [mode, rest, effectiveJump]);

  useEffect(() => {
    if (mode !== "idle" || engaged) return;
    const t1 = window.setTimeout(() => setJumpLevel(1), JUMP_STAGE_1_MS);
    const t2 = window.setTimeout(() => setJumpLevel(2), JUMP_STAGE_2_MS);
    const t3 = window.setTimeout(() => setJumpLevel(3), JUMP_STAGE_3_MS);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [mode, engaged]);

  useEffect(() => {
    if (mode !== "idle" || warmedRef.current) return;
    warmedRef.current = true;
    void prefetchGreeting();
  }, [mode, prefetchGreeting]);

  /* -------------------- teardown ------------------------------------ */
  const stopRecognition = useCallback(() => {
    window.clearTimeout(restartRef.current);
    const rec = recRef.current;
    recRef.current = null;
    if (!rec) return;
    rec.onstart = rec.onresult = rec.onerror = rec.onend = null;
    rec.abort();
  }, []);

  const stopRecorder = useCallback(() => {
    window.clearInterval(vadTimerRef.current);
    vadTimerRef.current = undefined;
    const rec = recorderRef.current;
    recorderRef.current = null;
    if (!rec) return;
    rec.ondataavailable = null;
    rec.onstop = null;
    if (rec.state !== "inactive") {
      try {
        rec.stop();
      } catch {
        // Ignore already-stopped recorder.
      }
    }
  }, []);

  const stopAll = useCallback(() => {
    sessionRef.current += 1;
    window.clearTimeout(silenceRef.current);
    stopRecognition();
    stopRecorder();
    stopSpeakRef.current?.();
    stopSpeakRef.current = null;
    audioRef.current?.pause();
    audioRef.current = null;
    window.speechSynthesis?.cancel();
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    analyserRef.current = null;
    timeDataRef.current = null;
    setMicReady(false);
    void audioCtxRef.current?.close();
    audioCtxRef.current = null;
  }, [stopRecognition, stopRecorder]);

  useEffect(
    () => () => {
      cancelGlide();
      stopAll();
    },
    [cancelGlide, stopAll],
  );

  /* -------------------- speaking ------------------------------------ */
  /** Resolves when playback ends. Deepgram (cached greeting / MSE streaming) else browser voice. */
  const speak = useCallback(
    async (text: string, session: number) => {
      if (await checkVoice()) {
        try {
          if (text === GREETING) {
            const cached = greetingBlobRef.current ?? (await prefetchGreeting());
            if (session !== sessionRef.current) return;
            if (cached) {
              const url = URL.createObjectURL(cached);
              const audio = new Audio(url);
              audioRef.current = audio;
              try {
                await new Promise<void>((resolve, reject) => {
                  stopSpeakRef.current = () => {
                    audio.onended = audio.onerror = null;
                    audio.pause();
                    audio.removeAttribute("src");
                    audio.load();
                    resolve();
                  };
                  audio.onended = () => resolve();
                  audio.onerror = () => reject(new Error("Audio playback failed"));
                  audio.play().catch(reject);
                });
              } finally {
                stopSpeakRef.current = null;
                URL.revokeObjectURL(url);
              }
              return;
            }
          }

          // Stream via MediaSource when supported so Chrome plays the very first MP3 chunk immediately.
          const streamUrl = `/api/assistant/tts?text=${encodeURIComponent(text)}`;
          if (typeof MediaSource !== "undefined" && MediaSource.isTypeSupported("audio/mpeg")) {
            const res = await fetch(streamUrl);
            if (!res.ok || !res.body) throw new Error("TTS stream failed");
            if (session !== sessionRef.current) {
              void res.body.cancel();
              return;
            }
            const ms = new MediaSource();
            const objUrl = URL.createObjectURL(ms);
            const audio = new Audio(objUrl);
            audioRef.current = audio;
            const reader = res.body.getReader();
            try {
              await new Promise<void>((resolve, reject) => {
                let aborted = false;
                stopSpeakRef.current = () => {
                  aborted = true;
                  audio.onended = audio.onerror = null;
                  audio.pause();
                  audio.removeAttribute("src");
                  audio.load();
                  void reader.cancel();
                  resolve();
                };
                audio.onended = () => resolve();
                audio.onerror = () => reject(new Error("Audio playback failed"));
                ms.addEventListener(
                  "sourceopen",
                  () => {
                    if (aborted || session !== sessionRef.current) return;
                    const sb = ms.addSourceBuffer("audio/mpeg");
                    const pump = async () => {
                      try {
                        while (!aborted && session === sessionRef.current) {
                          const { done, value } = await reader.read();
                          if (done) {
                            if (ms.readyState === "open") ms.endOfStream();
                            break;
                          }
                          if (!value?.byteLength) continue;
                          if (sb.updating) {
                            await new Promise<void>((r) =>
                              sb.addEventListener("updateend", () => r(), { once: true }),
                            );
                          }
                          if (aborted || ms.readyState !== "open") break;
                          sb.appendBuffer(value);
                          await new Promise<void>((r) =>
                            sb.addEventListener("updateend", () => r(), { once: true }),
                          );
                        }
                      } catch (err) {
                        if (!aborted) reject(err);
                      }
                    };
                    void pump();
                  },
                  { once: true },
                );
                audio.play().catch(reject);
              });
            } finally {
              stopSpeakRef.current = null;
              void reader.cancel();
              URL.revokeObjectURL(objUrl);
            }
            return;
          }

          const audio = new Audio(streamUrl);
          audioRef.current = audio;
          try {
            await new Promise<void>((resolve, reject) => {
              stopSpeakRef.current = () => {
                audio.onended = audio.onerror = null;
                audio.pause();
                resolve();
              };
              audio.onended = () => resolve();
              audio.onerror = () => reject(new Error("Audio playback failed"));
              audio.play().catch(reject);
            });
          } finally {
            stopSpeakRef.current = null;
          }
          return;
        } catch {
          // Fall through to the browser voice.
        }
      }
      if (session !== sessionRef.current || !window.speechSynthesis) return;
      await new Promise<void>((resolve) => {
        const utterance = new SpeechSynthesisUtterance(text);
        // Some browsers never fire `end` on long utterances; do not stay stuck in "speaking".
        const guard = window.setTimeout(resolve, Math.max(5000, text.length * 100));
        stopSpeakRef.current = () => {
          window.clearTimeout(guard);
          window.speechSynthesis.cancel();
          resolve();
        };
        utterance.onend = utterance.onerror = () => {
          window.clearTimeout(guard);
          resolve();
        };
        window.speechSynthesis.speak(utterance);
      });
      stopSpeakRef.current = null;
    },
    [checkVoice, prefetchGreeting],
  );

  /* -------------------- one turn ------------------------------------ */
  const answerAndSpeak = useCallback(
    async (question: string, session: number) => {
      let reply: string;
      try {
        reply = await askAssistant(question);
      } catch (error) {
        reply = error instanceof Error ? error.message : "Something went wrong.";
      }
      if (session !== sessionRef.current) return;

      setAnswer(reply);
      goPhase("speaking");
      await speak(reply, session);
      if (session !== sessionRef.current) return;

      transcriptRef.current = "";
      srDeliveredRef.current = false;
      setTranscript("");
      goPhase("listening");
    },
    [goPhase, speak],
  );

  const handleUtterance = useCallback(
    async (question: string) => {
      const session = sessionRef.current;
      window.clearTimeout(silenceRef.current);
      goPhase("thinking");
      stopRecognition();
      stopRecorder();
      await answerAndSpeak(question.slice(0, 1000), session);
    },
    [answerAndSpeak, goPhase, stopRecognition, stopRecorder],
  );

  const submitRecordedAudio = useCallback(
    async (blob: Blob, fallbackText: string, session: number, skipFinalStt: boolean) => {
      goPhase("thinking");
      stopRecognition();
      stopRecorder();
      let text = skipFinalStt ? fallbackText : "";
      if (!text) {
        try {
          text = (await transcribe(blob)).trim();
        } catch (err) {
          if (session === sessionRef.current && !fallbackText) {
            setNotice(err instanceof Error ? err.message : "Transcription failed");
          }
        }
      }
      if (!text) text = fallbackText;
      // Only bail if the assistant session was closed/reopened, NOT on listening->thinking effect cleanup.
      if (session !== sessionRef.current) return;
      if (!text) {
        goPhase("listening");
        return;
      }
      setNotice("");
      transcriptRef.current = text;
      setTranscript(text);
      setAnswer("");
      await answerAndSpeak(text.slice(0, 1000), session);
    },
    [answerAndSpeak, goPhase, stopRecognition, stopRecorder],
  );

  /* -------------------- listening ----------------------------------- */
  const getTimeRms = useCallback(() => {
    const analyser = analyserRef.current;
    const data = timeDataRef.current;
    if (!analyser || !data) return 0;
    analyser.getByteTimeDomainData(data);
    let sum = 0;
    for (const v of data) {
      const d = (v - 128) / 128;
      sum += d * d;
    }
    return Math.sqrt(sum / data.length);
  }, []);

  const getLevel = useCallback(() => Math.min(1, getTimeRms() * 5.5), [getTimeRms]);

  const startRecognition = useCallback(() => {
    if (recRef.current || blockedRef.current || srFailedRef.current) return;
    if (
      modeRef.current !== "open" ||
      phaseRef.current !== "listening" ||
      inputModeRef.current !== "voice"
    )
      return;
    const Recognition = getSpeechRecognition();
    if (!Recognition) return;

    const rec = new Recognition();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = navigator.language || "en-US";
    // Browsers end sessions on their own; keep what was heard before a restart.
    const heard = transcriptRef.current;

    rec.onresult = (event) => {
      const parts = [heard];
      for (let i = 0; i < event.results.length; i++) parts.push(event.results[i][0].transcript);
      const text = parts
        .map((part) => part.trim())
        .filter(Boolean)
        .join(" ");
      if (text) srDeliveredRef.current = true;
      transcriptRef.current = text;
      setTranscript(text);
      setAnswer("");

      window.clearTimeout(silenceRef.current);
      silenceRef.current = window.setTimeout(() => {
        const question = transcriptRef.current.trim();
        if (question && modeRef.current === "open" && phaseRef.current === "listening") {
          void handleUtterance(question);
        }
      }, SILENCE_MS);
    };
    rec.onerror = (event) => {
      if (event.error === "aborted" || event.error === "no-speech") return;
      // Browser speech recognition failed (e.g. "network", "service-not-allowed", "audio-capture"):
      // stop looping and let Deepgram MediaRecorder STT handle transcription when configured.
      srFailedRef.current = true;
      stopRecognition();
      void checkVoice().then((hasVoice) => {
        if (!hasVoice && modeRef.current === "open") {
          setNotice("Voice API offline — start API server for speech");
        }
      });
    };
    rec.onend = () => {
      recRef.current = null;
      if (
        modeRef.current === "open" &&
        phaseRef.current === "listening" &&
        !srFailedRef.current &&
        !blockedRef.current
      ) {
        restartRef.current = window.setTimeout(() => setRecNonce((n) => n + 1), 300);
      }
    };

    recRef.current = rec;
    try {
      rec.start();
    } catch {
      rec.onend();
    }
  }, [checkVoice, handleUtterance, stopRecognition]);

  useEffect(() => {
    if (mode === "open" && phase === "listening" && inputMode === "voice") startRecognition();
  }, [inputMode, mode, phase, recNonce, startRecognition]);

  // Deepgram STT via MediaRecorder + VAD whenever Web Speech API is unavailable or fails.
  useEffect(() => {
    if (mode !== "open" || phase !== "listening" || inputMode !== "voice" || !micReady) return;
    const stream = streamRef.current;
    if (!stream || typeof MediaRecorder === "undefined") return;

    let cancelled = false;
    const session = sessionRef.current;
    const mime = pickAudioMime();

    const run = async () => {
      const hasVoice = await checkVoice();
      if (cancelled || session !== sessionRef.current) return;
      if (!hasVoice) {
        if (!getSpeechRecognition() || srFailedRef.current) {
          setNotice("Voice API offline — start API server for speech");
        }
        return;
      }

      let chunks: BlobPart[] = [];
      let hadSpeech = false;
      let startedAt = performance.now();
      let speechStartedAt = 0;
      let lastSpeechAt = 0;
      let lastInterimAt = 0;
      let lastTextChangeAt = 0;
      let interimInFlight = false;
      let noiseFloor = 0.012;
      let consecutiveLoud = 0;
      let liveText = "";
      let recycling = false;
      let submitting = false;

      const startSegment = () => {
        if (cancelled || session !== sessionRef.current) return;
        chunks = [];
        hadSpeech = false;
        startedAt = performance.now();
        speechStartedAt = 0;
        lastSpeechAt = 0;
        lastInterimAt = 0;
        lastTextChangeAt = 0;
        interimInFlight = false;
        consecutiveLoud = 0;
        liveText = "";
        const rec = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
        rec.ondataavailable = (e) => {
          if (e.data.size > 0) chunks.push(e.data);
        };
        rec.onstop = () => {
          if (cancelled || session !== sessionRef.current) return;
          if (recycling) {
            recycling = false;
            startSegment();
            return;
          }
          if (!submitting) return;
          const blob = new Blob(chunks, { type: rec.mimeType || mime || "audio/webm" });
          if (blob.size < 800 && !liveText) {
            submitting = false;
            startSegment();
            return;
          }
          const skipFinalStt = Boolean(liveText && lastSpeechAt <= lastInterimAt);
          void submitRecordedAudio(blob, liveText, session, skipFinalStt);
        };
        recorderRef.current = rec;
        rec.start(250);
      };

      startSegment();

      vadTimerRef.current = window.setInterval(() => {
        if (cancelled || session !== sessionRef.current || submitting) return;
        if (modeRef.current !== "open" || phaseRef.current !== "listening") return;
        // Web Speech API is actively supplying live words; let its silence timer submit.
        if (srDeliveredRef.current) return;

        const now = performance.now();
        const rms = getTimeRms();
        const threshold = Math.max(VAD_MIN_RMS, noiseFloor * 2.5);
        if (rms > threshold) {
          consecutiveLoud += 1;
          if (consecutiveLoud >= 2) {
            if (!hadSpeech) {
              hadSpeech = true;
              speechStartedAt = now;
            }
            lastSpeechAt = now;
          }
        } else {
          consecutiveLoud = 0;
          noiseFloor = Math.min(0.03, noiseFloor * 0.92 + rms * 0.08);
        }

        const rec = recorderRef.current;
        if (!rec || rec.state !== "recording") return;

        // Render live interim transcript while new speech is arriving when Web Speech API isn't producing results.
        if (
          hadSpeech &&
          !interimInFlight &&
          chunks.length > 0 &&
          lastSpeechAt > lastInterimAt &&
          now - speechStartedAt >= 650 &&
          now - lastInterimAt >= VAD_INTERIM_MS
        ) {
          interimInFlight = true;
          lastInterimAt = now;
          const previewBlob = new Blob(chunks, { type: rec.mimeType || mime || "audio/webm" });
          void transcribe(previewBlob)
            .then((text) => {
              const trimmed = text.trim();
              if (
                !cancelled &&
                session === sessionRef.current &&
                !submitting &&
                !srDeliveredRef.current &&
                phaseRef.current === "listening" &&
                trimmed &&
                trimmed !== liveText
              ) {
                liveText = trimmed;
                lastTextChangeAt = performance.now();
                transcriptRef.current = trimmed;
                setTranscript(trimmed);
                setAnswer("");
              }
            })
            .catch(() => {
              // Final STT on silence handles errors/notices.
            })
            .finally(() => {
              interimInFlight = false;
            });
        }

        if (!hadSpeech && now - startedAt > VAD_RECYCLE_MS) {
          recycling = true;
          rec.stop();
        } else if (hadSpeech && !liveText && !interimInFlight && now - lastSpeechAt > 2500) {
          // Noise triggered VAD without producing any words; reset buffer cleanly.
          recycling = true;
          rec.stop();
        } else if (
          hadSpeech &&
          (now - lastSpeechAt >= VAD_SILENCE_MS ||
            (liveText && lastTextChangeAt > 0 && now - lastTextChangeAt >= VAD_SILENCE_MS))
        ) {
          submitting = true;
          window.clearInterval(vadTimerRef.current);
          vadTimerRef.current = undefined;
          rec.stop();
        }
      }, 80);
    };

    void run();

    return () => {
      cancelled = true;
      stopRecorder();
    };
  }, [checkVoice, getTimeRms, inputMode, micReady, mode, phase, stopRecorder, submitRecordedAudio]);

  // Allow barge-in only while speaking (never while thinking) after 3s of continuous user speech.
  const interruptSpeaking = useCallback(() => {
    if (modeRef.current !== "open" || phaseRef.current !== "speaking") return;
    sessionRef.current += 1;
    stopSpeakRef.current?.();
    stopSpeakRef.current = null;
    transcriptRef.current = "";
    srDeliveredRef.current = false;
    setTranscript("");
    setAnswer("");
    setNotice("");
    goPhase("listening");
  }, [goPhase]);

  useEffect(() => {
    if (mode !== "open" || phase !== "speaking" || inputMode !== "voice" || !micReady) return;
    let speakStartAt = 0;
    let lastVoiceAt = 0;
    let consecutiveLoud = 0;
    const timer = window.setInterval(() => {
      if (
        modeRef.current !== "open" ||
        phaseRef.current !== "speaking" ||
        inputModeRef.current !== "voice"
      )
        return;
      const now = performance.now();
      if (getTimeRms() > INTERRUPT_RMS) {
        consecutiveLoud += 1;
        if (consecutiveLoud >= 2) {
          if (!speakStartAt) speakStartAt = now;
          lastVoiceAt = now;
          if (now - speakStartAt >= INTERRUPT_MS) {
            window.clearInterval(timer);
            interruptSpeaking();
          }
        }
      } else {
        consecutiveLoud = 0;
        if (speakStartAt && now - lastVoiceAt > INTERRUPT_GAP_MS) {
          speakStartAt = 0;
        }
      }
    }, 80);
    return () => window.clearInterval(timer);
  }, [getTimeRms, inputMode, interruptSpeaking, micReady, mode, phase]);

  const startMic = useCallback(async () => {
    const session = sessionRef.current;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      const ctx = audioCtxRef.current;
      if (session !== sessionRef.current || !ctx) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      if (ctx.state === "suspended") {
        await ctx.resume();
      }
      streamRef.current = stream;
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      ctx.createMediaStreamSource(stream).connect(analyser);
      timeDataRef.current = new Uint8Array(analyser.fftSize);
      analyserRef.current = analyser;
      setMicReady(true);
    } catch {
      if (session !== sessionRef.current) return;
      blockedRef.current = true;
      stopRecognition();
      setNotice("Microphone access is blocked");
    }
  }, [stopRecognition]);

  /* -------------------- open / close -------------------------------- */
  const fadeBackdrop = useCallback((opacity: number) => {
    const backdrop = backdropRef.current;
    if (!backdrop) return;
    animate(backdrop, { opacity, duration: prefersReduced() ? 0 : 400, ease: "outQuad" });
  }, []);

  const open = useCallback(() => {
    if (modeRef.current !== "idle") return;
    sessionRef.current += 1;
    blockedRef.current = false;
    srFailedRef.current = false;
    srDeliveredRef.current = false;
    transcriptRef.current = "";
    setNotice("");
    setTranscript("");
    setAnswer("");
    setMicReady(false);
    setJumpLevel(0);
    setOrbActive(false);
    setLabelActive(false);
    inputModeRef.current = "voice";
    setInputMode("voice");
    setChatMessages([]);
    setTextPending(false);
    void prefetchGreeting();
    goPhase("listening");
    goMode("opening");
    // Created inside the user gesture so the browser lets it run.
    audioCtxRef.current = new AudioContext();
    void startMic();
    fadeBackdrop(1);
    glide(true, () => {
      goMode("open");
      if (inputModeRef.current !== "voice") return;
      const session = sessionRef.current;
      setAnswer(GREETING);
      goPhase("speaking");
      void (async () => {
        await speak(GREETING, session);
        if (session !== sessionRef.current || inputModeRef.current !== "voice") return;
        // Keep the greeting text visible; it clears on first user transcript (setAnswer("") in onresult).
        goPhase("listening");
      })();
    });
  }, [fadeBackdrop, glide, goMode, goPhase, prefetchGreeting, speak, startMic]);

  const close = useCallback(() => {
    if (modeRef.current !== "open" && modeRef.current !== "opening") return;
    stopAll();
    transcriptRef.current = "";
    srDeliveredRef.current = false;
    setTranscript("");
    setAnswer("");
    setTextPending(false);
    setJumpLevel(0);
    setRest("connecting");
    goMode("closing");
    fadeBackdrop(0);
    glide(false, () => goMode("idle"));
  }, [fadeBackdrop, glide, goMode, stopAll]);

  const switchInputMode = useCallback(
    (next: InputMode) => {
      if (next === inputModeRef.current) return;
      inputModeRef.current = next;
      setInputMode(next);
      if (next === "text") {
        stopAll();
        return;
      }
      setNotice("");
      transcriptRef.current = "";
      srDeliveredRef.current = false;
      setTranscript("");
      setAnswer("");
      goPhase("listening");
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioContext();
      }
      if (!streamRef.current) {
        void startMic();
      }
    },
    [goPhase, startMic, stopAll],
  );

  const handleTextSubmit = useCallback(async (prompt: string) => {
    const session = sessionRef.current;
    setChatMessages((prev) => [...prev, { role: "user", text: prompt }]);
    setTextPending(true);
    let reply: string;
    try {
      reply = await askAssistant(prompt.slice(0, 1000));
    } catch (error) {
      reply = error instanceof Error ? error.message : "Something went wrong.";
    }
    if (session !== sessionRef.current || inputModeRef.current !== "text") return;
    setChatMessages((prev) => [...prev, { role: "assistant", text: reply }]);
    setTextPending(false);
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages, textPending]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close]);

  // Keep the newest lines at the bottom while older lines move up and fade out at the top.
  useEffect(() => {
    const el = scrollRef.current;
    const content = scrollContentRef.current;
    if (!el || !content) return;
    const stickBottom = () => {
      el.scrollTop = el.scrollHeight;
    };
    stickBottom();
    const ro = new ResizeObserver(stickBottom);
    ro.observe(content);
    return () => ro.disconnect();
  }, [mode, transcript, answer]);

  const onStageKey = (event: ReactKeyboardEvent) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    open();
  };

  const idle = mode === "idle";
  const shown = mode === "opening" || mode === "open";
  const jumpClass = effectiveJump > 0 ? `orb-jump-${effectiveJump}` : undefined;
  const orbState: VoiceOrbState = shown ? phase : effectiveJump > 0 ? "idle" : rest;

  const engageHandlers = (setActive: (active: boolean) => void) => {
    const enter = () => {
      setActive(true);
      setJumpLevel(0);
      void prefetchGreeting();
    };
    const leave = () => {
      setActive(false);
      setJumpLevel(0);
    };
    return { onMouseEnter: enter, onMouseLeave: leave, onFocus: enter, onBlur: leave };
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-[60] grid place-items-center">
      <div
        ref={backdropRef}
        aria-hidden="true"
        onClick={close}
        className={`bg-cream/60 absolute inset-0 opacity-0 backdrop-blur-xl ${
          shown ? "pointer-events-auto" : "invisible transition-[visibility] delay-500"
        }`}
      />

      <div
        ref={stageRef}
        role={idle ? "button" : undefined}
        aria-label={idle ? "Open voice assistant" : undefined}
        tabIndex={idle ? 0 : undefined}
        onClick={idle ? open : undefined}
        onKeyDown={idle ? onStageKey : undefined}
        {...(idle ? engageHandlers(setOrbActive) : {})}
        className={`relative rounded-full opacity-0 will-change-transform ${
          idle || (mode === "open" && inputMode === "voice")
            ? "pointer-events-auto"
            : "pointer-events-none"
        } ${idle ? "cursor-pointer" : ""}`}
      >
        <div
          className={`transition-opacity duration-200 ${
            shown && inputMode === "text" ? "opacity-0" : "opacity-100"
          }`}
        >
          <div className={jumpClass}>
            <VoiceOrb size={ORB_PX} state={orbState} level={getLevel} />
          </div>
        </div>
      </div>

      {idle && (
        <button
          type="button"
          onClick={open}
          {...engageHandlers(setLabelActive)}
          style={{
            right: MARGIN_RIGHT + SMALL_PX / 2,
            bottom: MARGIN_BOTTOM - 28,
          }}
          className="text-foreground/70 hover:text-foreground pointer-events-auto fixed translate-x-1/2 cursor-pointer text-base font-medium tracking-wide whitespace-nowrap transition-colors"
        >
          Assistant
        </button>
      )}

      {shown && (
        <div className="pointer-events-none fixed inset-x-0 top-6 z-[62] flex justify-center px-6">
          <div
            role="tablist"
            aria-label="Assistant mode"
            className="bg-secondary/90 border-border pointer-events-auto relative inline-flex items-center rounded-full border p-1 shadow-xs backdrop-blur-md"
          >
            {(["voice", "text"] as const).map((tab) => {
              const active = inputMode === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => switchInputMode(tab)}
                  className={`relative z-10 flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium capitalize transition-colors ${
                    active ? "text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="assistant-mode-pill"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      className="bg-primary absolute inset-0 -z-10 rounded-full shadow-xs"
                    />
                  )}
                  {tab === "voice" ? (
                    <Mic className="size-3.5" />
                  ) : (
                    <MessageSquareText className="size-3.5" />
                  )}
                  {tab}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {shown && inputMode === "voice" && (
        <>
          {/* Indicator text box: fixed independently above the orb */}
          <div
            style={{ top: "calc(50% - 9.5rem)" }}
            className="pointer-events-none fixed inset-x-0 z-[61] flex justify-center px-6 text-center text-base font-medium"
          >
            <ThinkingIndicator
              showIcon={false}
              words={[notice || PHASE_LABELS[phase]]}
              className="justify-center"
            />
          </div>

          {/* Listening / Responding text box: compact fixed height, bottom-anchored so older lines move up and fade out at top */}
          <div
            ref={scrollRef}
            aria-live="polite"
            style={{ top: "calc(50% + 8.5rem)", height: "8.5rem" }}
            className="mask-fade-t pointer-events-auto fixed inset-x-0 z-[61] mx-auto w-full max-w-xl overflow-y-auto px-6 text-center text-lg leading-relaxed [scrollbar-width:none]"
          >
            <div
              ref={scrollContentRef}
              className="flex min-h-full flex-col justify-end gap-2 pt-10 pb-1"
            >
              {transcript && (
                <div data-slot="listening-text">
                  <CharText text={transcript} />
                </div>
              )}
              {answer && (
                <div data-slot="responding-text">
                  <p className="text-foreground">
                    {answer.split(/\s+/).map((word, i) => (
                      <span key={`${i}-${word}`}>
                        <span className="word-in" style={{ animationDelay: `${i * 45}ms` }}>
                          {word}
                        </span>{" "}
                      </span>
                    ))}
                  </p>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {shown && inputMode === "text" && (
        <div className="pointer-events-none fixed inset-x-0 top-20 bottom-6 z-[61] mx-auto flex w-full max-w-2xl flex-col justify-end gap-4 px-4 sm:px-6">
          {chatMessages.length > 0 && (
            <div className="mask-fade-t pointer-events-auto flex-1 overflow-y-auto px-1 pt-8 pb-2 [scrollbar-width:none]">
              <div className="flex min-h-full flex-col justify-end gap-3">
                {chatMessages.map((msg, idx) => (
                  <div
                    key={idx}
                    className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                        msg.role === "user"
                          ? "bg-primary text-primary-foreground rounded-br-xs"
                          : "bg-card border-border text-foreground rounded-bl-xs border shadow-xs"
                      }`}
                    >
                      {msg.text}
                    </div>
                  </div>
                ))}
                <div ref={chatEndRef} />
              </div>
            </div>
          )}

          <div className="pointer-events-auto w-full">
            <AiMascotInput
              title="Ask Lovely Tomato"
              subtitle="Ask about ordering, H3 dispatch, riders, or live tracking"
              placeholder="Ask anything about Tomato Live..."
              showWelcome={chatMessages.length === 0}
              isProcessing={textPending}
              onSubmit={handleTextSubmit}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default VoiceAssistant;
