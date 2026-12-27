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
import { VoiceOrb, type VoiceOrbState } from "@/components/assistant/voice-orb";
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
type Position = { x: number; y: number; s: number };

const ORB_PX = 224;
const SMALL_PX = 76;
const MARGIN_RIGHT = 72;
const MARGIN_BOTTOM = 52;
const SILENCE_MS = 1800;
const VAD_THRESHOLD = 0.045;
const VAD_SILENCE_MS = 1400;
const VAD_RECYCLE_MS = 4000;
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

export const VoiceAssistant: FC = () => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const backdropRef = useRef<HTMLDivElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const positionRef = useRef<Position>(CENTER);
  const glideRafRef = useRef<number>(0);

  // Audio plumbing
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const freqDataRef = useRef<Uint8Array<ArrayBuffer> | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const voiceEnabledRef = useRef(false);

  // Speech recognition & MediaRecorder fallback
  const recRef = useRef<SpeechRecognitionLike | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const vadTimerRef = useRef<number | undefined>(undefined);
  const silenceRef = useRef<number | undefined>(undefined);
  const restartRef = useRef<number | undefined>(undefined);
  const transcriptRef = useRef("");
  const blockedRef = useRef(false);
  const srFailedRef = useRef(false);

  // Bumped on every open/close so late async work from an old session is dropped.
  const sessionRef = useRef(0);
  const modeRef = useRef<Mode>("idle");
  const phaseRef = useRef<Phase>("listening");

  const [mode, setMode] = useState<Mode>("idle");
  const [phase, setPhase] = useState<Phase>("listening");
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
    audioRef.current?.pause();
    audioRef.current = null;
    window.speechSynthesis?.cancel();
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    analyserRef.current = null;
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
  /** Resolves when playback ends. Deepgram when configured, else the browser voice. */
  const speak = useCallback(
    async (text: string, session: number) => {
      if (await checkVoice()) {
        try {
          const blob = await synthesize(text);
          if (session !== sessionRef.current) return;
          const url = URL.createObjectURL(blob);
          const audio = new Audio(url);
          audioRef.current = audio;
          try {
            await new Promise<void>((resolve, reject) => {
              audio.onended = () => resolve();
              audio.onerror = () => reject(new Error("Audio playback failed"));
              audio.play().catch(reject);
            });
          } finally {
            URL.revokeObjectURL(url);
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
        utterance.onend = utterance.onerror = () => {
          window.clearTimeout(guard);
          resolve();
        };
        window.speechSynthesis.speak(utterance);
      });
    },
    [checkVoice],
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
      await answerAndSpeak(question, session);
    },
    [answerAndSpeak, goPhase, stopRecognition, stopRecorder],
  );

  /* -------------------- listening ----------------------------------- */
  const getLevel = useCallback(() => {
    const analyser = analyserRef.current;
    const data = freqDataRef.current;
    if (!analyser || !data) return 0;
    analyser.getByteFrequencyData(data);
    let sum = 0;
    for (const v of data) sum += v * v;
    return Math.min(1, (Math.sqrt(sum / data.length) / 255) * 1.8);
  }, []);

  const startRecognition = useCallback(() => {
    if (recRef.current || blockedRef.current || srFailedRef.current) return;
    if (modeRef.current !== "open" || phaseRef.current !== "listening") return;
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
    if (mode === "open" && phase === "listening") startRecognition();
  }, [mode, phase, recNonce, startRecognition]);

  // Deepgram STT via MediaRecorder + VAD whenever Web Speech API is unavailable or fails.
  useEffect(() => {
    if (mode !== "open" || phase !== "listening" || !micReady) return;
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
      let lastSpeechAt = 0;
      let recycling = false;
      let submitting = false;

      const startSegment = () => {
        if (cancelled || session !== sessionRef.current) return;
        chunks = [];
        hadSpeech = false;
        startedAt = performance.now();
        lastSpeechAt = 0;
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
          if (blob.size < 800) {
            submitting = false;
            startSegment();
            return;
          }
          void (async () => {
            goPhase("thinking");
            stopRecognition();
            let text = "";
            try {
              text = (await transcribe(blob)).trim();
            } catch (err) {
              if (session === sessionRef.current) {
                setNotice(err instanceof Error ? err.message : "Transcription failed");
              }
            }
            if (cancelled || session !== sessionRef.current) return;
            if (!text) {
              submitting = false;
              goPhase("listening");
              return;
            }
            setNotice("");
            transcriptRef.current = text;
            setTranscript(text);
            setAnswer("");
            await answerAndSpeak(text, session);
          })();
        };
        recorderRef.current = rec;
        rec.start(250);
      };

      startSegment();

      vadTimerRef.current = window.setInterval(() => {
        if (cancelled || session !== sessionRef.current || submitting) return;
        if (modeRef.current !== "open" || phaseRef.current !== "listening") return;
        // Web Speech API is actively supplying live words; let its silence timer submit.
        if (transcriptRef.current.trim()) return;

        const now = performance.now();
        if (getLevel() > VAD_THRESHOLD) {
          hadSpeech = true;
          lastSpeechAt = now;
          return;
        }

        const rec = recorderRef.current;
        if (!rec || rec.state !== "recording") return;

        if (!hadSpeech && now - startedAt > VAD_RECYCLE_MS) {
          recycling = true;
          rec.stop();
        } else if (hadSpeech && now - lastSpeechAt > VAD_SILENCE_MS) {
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
  }, [answerAndSpeak, checkVoice, getLevel, goPhase, micReady, mode, phase, stopRecognition, stopRecorder]);

  const startMic = useCallback(async () => {
    const session = sessionRef.current;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const ctx = audioCtxRef.current;
      if (session !== sessionRef.current || !ctx) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      if (ctx.state === "suspended") {
        void ctx.resume();
      }
      streamRef.current = stream;
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      ctx.createMediaStreamSource(stream).connect(analyser);
      freqDataRef.current = new Uint8Array(analyser.frequencyBinCount);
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
    transcriptRef.current = "";
    setNotice("");
    setTranscript("");
    setAnswer("");
    setMicReady(false);
    setJumpLevel(0);
    setOrbActive(false);
    setLabelActive(false);
    void checkVoice();
    goPhase("listening");
    goMode("opening");
    // Created inside the user gesture so the browser lets it run.
    audioCtxRef.current = new AudioContext();
    void startMic();
    fadeBackdrop(1);
    glide(true, () => {
      goMode("open");
      const session = sessionRef.current;
      setAnswer(GREETING);
      goPhase("speaking");
      void (async () => {
        await speak(GREETING, session);
        if (session !== sessionRef.current) return;
        // Keep the greeting text visible; it clears on first user transcript (setAnswer("") in onresult).
        goPhase("listening");
      })();
    });
  }, [checkVoice, fadeBackdrop, glide, goMode, goPhase, speak, startMic]);

  const close = useCallback(() => {
    if (modeRef.current !== "open" && modeRef.current !== "opening") return;
    stopAll();
    transcriptRef.current = "";
    setTranscript("");
    setAnswer("");
    setJumpLevel(0);
    setRest("connecting");
    goMode("closing");
    fadeBackdrop(0);
    glide(false, () => goMode("idle"));
  }, [fadeBackdrop, glide, goMode, stopAll]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close]);

  // Keep the newest words above the bottom fade.
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = answer ? 0 : el.scrollHeight;
  }, [transcript, answer]);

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
          idle || mode === "open" ? "pointer-events-auto" : "pointer-events-none"
        } ${idle ? "cursor-pointer" : ""}`}
      >
        <div className={jumpClass}>
          <VoiceOrb size={ORB_PX} state={orbState} level={getLevel} />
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
        <div className="pointer-events-none fixed inset-0 z-[61] flex flex-col items-center justify-center gap-10 px-6">
          <div className="text-center text-base font-medium">
            <ThinkingIndicator
              showIcon={false}
              words={[notice || PHASE_LABELS[phase]]}
              className="justify-center"
            />
          </div>

          <div aria-hidden className="h-56 w-56" />

          <div
            ref={scrollRef}
            aria-live="polite"
            className="pointer-events-auto w-full max-w-xl overflow-y-auto px-2 text-center text-lg leading-relaxed [scrollbar-width:none]"
            style={{ maxHeight: "28vh" }}
          >
            {transcript && <p className="text-foreground/80">{transcript}</p>}
            {answer && (
              <p className="text-foreground mt-3">
                {answer.split(/\s+/).map((word, i) => (
                  <span key={`${i}-${word}`}>
                    <span className="word-in" style={{ animationDelay: `${i * 45}ms` }}>
                      {word}
                    </span>{" "}
                  </span>
                ))}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default VoiceAssistant;
