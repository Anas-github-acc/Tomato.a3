"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUp, Brain, Mic } from "lucide-react";
import { transcribe } from "@/lib/assistant/ask";

export type RobotEmotion = "reading" | "thinking";

export interface AiMascotInputProps {
  /** Callback fired when user submits a message */
  onSubmit?: (prompt: string) => void | Promise<void>;
  /** Optional controlled thinking/processing state */
  isProcessing?: boolean;
  /** Optional controlled prompt text */
  value?: string;
  /** Optional change handler for controlled prompt text */
  onChange?: (value: string) => void;
  /** Disable the entire input */
  disabled?: boolean;
  /** Initial or default placeholder */
  placeholder?: string;
  /** Welcome title displayed initially */
  title?: string;
  /** Welcome subtitle */
  subtitle?: string;
  /** Whether to show the welcome banner */
  showWelcome?: boolean;
  /** Toggle voice dictation button */
  enableVoice?: boolean;
  /** Extra CSS classes for the inner input card */
  className?: string;
  /** Extra CSS classes for the outer wrapper */
  containerClassName?: string;
}

interface ISpeechRecognitionEvent {
  results: {
    length: number;
    [index: number]: {
      [index: number]: {
        transcript: string;
      };
    };
  };
}

interface ISpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onstart: (() => void) | null;
  onresult: ((event: ISpeechRecognitionEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionConstructor = new () => ISpeechRecognitionInstance;

export function EyeLED({
  emotion,
  isBlinking,
  offsetX,
}: {
  emotion: RobotEmotion;
  isBlinking: boolean;
  offsetX: number;
}) {
  const isThinking = emotion === "thinking";

  if (isBlinking && !isThinking) {
    return <div className="h-1 w-2.5 rounded-xs bg-emerald-400 shadow-[0_0_6px_#10b981]" />;
  }

  if (isThinking) {
    return (
      <motion.div
        className="h-3.5 w-2.5 rounded-xs bg-amber-300 shadow-[0_0_10px_#facc15,0_0_18px_rgba(250,204,21,0.4)]"
        animate={{ y: [-1, -3, -1] }}
        transition={{ duration: 1.2, repeat: Infinity, ease: "easeInOut" }}
      />
    );
  }

  return (
    <motion.div
      className="h-4.5 w-2.5 rounded-xs bg-emerald-400 shadow-[0_0_12px_#34d399,0_0_20px_rgba(52,211,153,0.45)]"
      animate={{ x: offsetX }}
      transition={{ type: "spring", stiffness: 300, damping: 25 }}
    />
  );
}

export function RobotBeta({
  emotion,
  textLength = 0,
  isListening = false,
}: {
  emotion: RobotEmotion;
  textLength?: number;
  isListening?: boolean;
}) {
  const [isBlinking, setIsBlinking] = useState(false);

  useEffect(() => {
    let blinkTimeout: number | undefined;
    const interval = window.setInterval(() => {
      if (emotion !== "thinking") {
        setIsBlinking(true);
        blinkTimeout = window.setTimeout(() => setIsBlinking(false), 140);
      }
    }, 3200);
    return () => {
      window.clearInterval(interval);
      window.clearTimeout(blinkTimeout);
    };
  }, [emotion]);

  const eyeOffset = Math.sin(textLength * 0.45) * 6;

  const sideEarStyle = isListening
    ? "bg-red-500 shadow-[0_0_10px_#ef4444,0_0_18px_rgba(239,68,68,0.7)] animate-pulse"
    : emotion === "thinking"
      ? "bg-amber-400 shadow-[0_0_8px_#facc15]"
      : "bg-emerald-400 shadow-[0_0_8px_#10b981]";

  return (
    <motion.div
      className="relative flex select-none flex-col items-center justify-center px-2.5 pt-2"
      animate={{
        y: emotion === "thinking" ? [0, -5, 0] : [0, -2, 0],
      }}
      transition={{
        y: { duration: 2.2, repeat: Infinity, ease: "easeInOut" },
      }}
    >
      <div className="relative z-0 -mb-2 flex w-20 justify-between px-2">
        <div className="bg-secondary border-foreground/15 h-4 w-3.5 rounded-tl-xl border-2" />
        <div className="bg-secondary border-foreground/15 h-4 w-3.5 rounded-tr-xl border-2" />
      </div>

      <div className="relative flex items-center justify-center">
        <div className={`absolute -left-1.5 h-5 w-1 rounded-l-xs transition-all duration-300 ${sideEarStyle}`} />
        <div className={`absolute -right-1.5 h-5 w-1 rounded-r-xs transition-all duration-300 ${sideEarStyle}`} />

        <div className="bg-secondary border-foreground/15 z-10 flex h-15 w-22 items-center justify-center rounded-xl border-2 p-1.5 shadow-[0_4px_14px_rgba(22,24,25,0.08)]">
          <div className="relative flex h-full w-full items-center justify-center gap-3.5 overflow-hidden rounded-lg bg-[#050505] shadow-[inset_0_2px_5px_rgba(0,0,0,0.95)]">
            <div className="relative z-10 flex items-center justify-center gap-3.5">
              <EyeLED emotion={emotion} isBlinking={isBlinking} offsetX={eyeOffset} />
              <EyeLED emotion={emotion} isBlinking={isBlinking} offsetX={eyeOffset} />
            </div>

            <div
              className="pointer-events-none absolute inset-0 z-20"
              style={{
                backgroundImage: "linear-gradient(rgba(0, 0, 0, 0) 50%, rgba(0, 0, 0, 0.72) 50%)",
                backgroundSize: "100% 4px",
              }}
            />

            <div className="pointer-events-none absolute inset-0 z-20 shadow-[inset_0_0_8px_rgba(0,0,0,0.9)]" />
          </div>
        </div>
      </div>
    </motion.div>
  );
}

const DICTATION_BARS = [
  { min: 4, max: 13, duration: 0.45 },
  { min: 6, max: 18, duration: 0.55 },
  { min: 8, max: 22, duration: 0.38 },
  { min: 5, max: 16, duration: 0.5 },
  { min: 4, max: 11, duration: 0.42 },
];

export function AiMascotInput({
  onSubmit,
  isProcessing: controlledProcessing,
  value: controlledValue,
  onChange: onControlledChange,
  disabled = false,
  placeholder = "How can I help you today? Type or speak...",
  title = "How can I help you today?",
  subtitle = "Type a prompt or query to get started",
  showWelcome = true,
  enableVoice = true,
  className = "",
  containerClassName = "",
}: AiMascotInputProps) {
  const [internalPrompt, setInternalPrompt] = useState("");
  const [internalSending, setInternalSending] = useState(false);
  const [isListening, setIsListening] = useState(false);

  const isControlledValue = controlledValue !== undefined;
  const promptText = isControlledValue ? controlledValue : internalPrompt;

  const handlePromptChange = useCallback(
    (val: string) => {
      if (onControlledChange) onControlledChange(val);
      if (!isControlledValue) setInternalPrompt(val);
    },
    [isControlledValue, onControlledChange],
  );

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const sendTimeoutRef = useRef<number | null>(null);
  const recognitionRef = useRef<ISpeechRecognitionInstance | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const isListeningRef = useRef(false);
  const hasReceivedSpeechRef = useRef(false);
  const basePromptRef = useRef("");

  const isSending = controlledProcessing !== undefined ? controlledProcessing : internalSending;

  const stopListening = useCallback(() => {
    isListeningRef.current = false;
    setIsListening(false);
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors on closed recognition.
      }
      recognitionRef.current = null;
    }
    const mr = mediaRecorderRef.current;
    mediaRecorderRef.current = null;
    if (mr && mr.state !== "inactive") {
      try {
        mr.stop();
      } catch {
        // Ignore already-stopped recorder.
      }
    }
    mediaStreamRef.current?.getTracks().forEach((t) => t.stop());
    mediaStreamRef.current = null;
  }, []);

  useEffect(() => {
    return () => {
      if (sendTimeoutRef.current !== null) {
        window.clearTimeout(sendTimeoutRef.current);
      }
      stopListening();
    };
  }, [stopListening]);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      const scrollH = textareaRef.current.scrollHeight;
      const newHeight = Math.max(54, Math.min(scrollH, 220));
      textareaRef.current.style.height = `${newHeight}px`;
    }
  }, [promptText]);

  const startMediaFallback = useCallback(async () => {
    if (disabled) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!isListeningRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      mediaStreamRef.current = stream;
      const mime = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : MediaRecorder.isTypeSupported("audio/webm")
          ? "audio/webm"
          : "";
      const chunks: BlobPart[] = [];
      const mr = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
      mr.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };
      mr.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        mediaStreamRef.current = null;
        if (chunks.length === 0) return;
        const blob = new Blob(chunks, { type: mr.mimeType || mime || "audio/webm" });
        if (blob.size < 800) return;
        void transcribe(blob)
          .then((text) => {
            const clean = text.trim();
            if (clean) handlePromptChange(basePromptRef.current + clean);
          })
          .catch(() => {
            // Silently ignore if Deepgram STT isn't configured.
          });
      };
      mediaRecorderRef.current = mr;
      mr.start(250);
    } catch {
      stopListening();
    }
  }, [disabled, handlePromptChange, stopListening]);

  const startListening = () => {
    if (disabled) return;
    hasReceivedSpeechRef.current = false;
    setIsListening(true);
    isListeningRef.current = true;
    basePromptRef.current = promptText ? promptText.trim() + " " : "";

    const w =
      typeof window !== "undefined"
        ? (window as unknown as {
            SpeechRecognition?: SpeechRecognitionConstructor;
            webkitSpeechRecognition?: SpeechRecognitionConstructor;
          })
        : {};
    const SpeechRecognitionClass = w.SpeechRecognition || w.webkitSpeechRecognition;

    if (!SpeechRecognitionClass) {
      void startMediaFallback();
      return;
    }

    try {
      const recognition = new SpeechRecognitionClass();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = typeof navigator !== "undefined" && navigator.language ? navigator.language : "en-US";

      recognition.onstart = () => {
        setIsListening(true);
        isListeningRef.current = true;
      };

      recognition.onresult = (event: ISpeechRecognitionEvent) => {
        hasReceivedSpeechRef.current = true;
        let transcript = "";
        for (let i = 0; i < event.results.length; i++) {
          const item = event.results[i];
          if (item?.[0]) transcript += item[0].transcript;
        }
        if (transcript) handlePromptChange(basePromptRef.current + transcript);
      };

      recognition.onerror = (event: { error: string }) => {
        if (event.error === "no-speech") return;
        if (!hasReceivedSpeechRef.current && isListeningRef.current) {
          try {
            recognition.stop();
          } catch {
            // Ignore stop error.
          }
          recognitionRef.current = null;
          void startMediaFallback();
        } else {
          stopListening();
        }
      };

      recognition.onend = () => {
        if (isListeningRef.current && hasReceivedSpeechRef.current) {
          try {
            recognition.start();
          } catch {
            stopListening();
          }
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      void startMediaFallback();
    }
  };

  const toggleListening = () => {
    if (disabled) return;
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };

  const isTyping = promptText.length > 0 || isListening;
  const currentEmotion: RobotEmotion = isSending ? "thinking" : "reading";

  const handleSend = async () => {
    if (disabled || !promptText.trim() || isSending) return;
    stopListening();
    const submitted = promptText.trim();

    if (onSubmit) {
      setInternalSending(true);
      try {
        await onSubmit(submitted);
      } finally {
        setInternalSending(false);
        if (!isControlledValue) setInternalPrompt("");
      }
    } else {
      setInternalSending(true);
      sendTimeoutRef.current = window.setTimeout(() => {
        setInternalSending(false);
        if (!isControlledValue) setInternalPrompt("");
        sendTimeoutRef.current = null;
      }, 1500);
    }
  };

  const handleCancel = () => {
    stopListening();
    if (sendTimeoutRef.current !== null) {
      window.clearTimeout(sendTimeoutRef.current);
      sendTimeoutRef.current = null;
    }
    setInternalSending(false);
  };

  return (
    <div className={`relative flex w-full flex-col items-center ${containerClassName}`}>
      <AnimatePresence>
        {showWelcome && !isTyping && (
          <motion.div
            key="welcome-header"
            initial={{ opacity: 0, y: -6, height: 0 }}
            animate={{ opacity: 1, y: 0, height: "auto" }}
            exit={{ opacity: 0, y: -6, height: 0, transition: { duration: 0.22 } }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="mb-3.5 flex w-full select-none flex-col items-center justify-center gap-3.5 text-center sm:mb-4 sm:flex-row sm:justify-start sm:gap-4.5 sm:text-left"
          >
            <motion.div layoutId="robot-mascot-container" className="shrink-0">
              <RobotBeta emotion="reading" textLength={0} isListening={isListening} />
            </motion.div>

            <div>
              <h2 className="text-foreground text-xl font-bold tracking-tight sm:text-2xl">
                {title}
              </h2>
              {subtitle && (
                <p className="text-muted-foreground mt-0.5 text-xs font-medium sm:text-sm">
                  {subtitle}
                </p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div
        className="relative w-full"
        animate={{ paddingTop: isTyping ? 72 : 0 }}
        transition={{ type: "spring", stiffness: 320, damping: 26 }}
      >
        {isTyping && (
          <motion.div
            layoutId="robot-mascot-container"
            transition={{ type: "spring", stiffness: 320, damping: 26 }}
            className="pointer-events-none absolute top-1 right-4 z-20 sm:right-6"
          >
            <RobotBeta
              emotion={currentEmotion}
              textLength={promptText.length}
              isListening={isListening}
            />
          </motion.div>
        )}

        <div
          className={`bg-card border-border focus-within:border-foreground/30 relative z-10 w-full rounded-3xl border p-4 shadow-[0_20px_50px_rgba(22,24,25,0.06)] transition-all duration-300 focus-within:shadow-[0_25px_60px_rgba(22,24,25,0.09)] sm:p-5 ${
            disabled ? "cursor-not-allowed opacity-60" : ""
          } ${className}`}
        >
          <div className="relative w-full">
            <textarea
              ref={textareaRef}
              value={promptText}
              onChange={(e) => handlePromptChange(e.target.value)}
              disabled={disabled}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void handleSend();
                }
              }}
              placeholder={
                isListening
                  ? "Listening to your voice... Speak your mind"
                  : isSending
                    ? "Thinking response..."
                    : placeholder
              }
              className="text-foreground placeholder:text-muted-foreground/60 max-h-56 w-full resize-none overflow-y-auto bg-transparent text-base leading-relaxed font-medium outline-hidden transition-[height] duration-150 focus:outline-none"
              style={{ minHeight: "54px" }}
            />
          </div>

          <div className="border-border/70 flex items-center justify-end gap-2 border-t pt-3">
            <AnimatePresence>
              {isListening && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.85, x: 6 }}
                  animate={{ opacity: 1, scale: 1, x: 0 }}
                  exit={{ opacity: 0, scale: 0.85, x: 6 }}
                  transition={{ duration: 0.18 }}
                  className="mr-auto flex h-8 shrink-0 items-center gap-1 rounded-xl border border-red-500/25 bg-red-500/10 px-2.5 shadow-[0_0_12px_rgba(239,68,68,0.2)]"
                  title="Voice dictation active"
                >
                  {DICTATION_BARS.map((bar, i) => (
                    <motion.span
                      key={i}
                      className="w-1 rounded-full bg-red-500"
                      animate={{
                        height: [`${bar.min}px`, `${bar.max}px`, `${bar.min}px`],
                        opacity: [0.7, 1, 0.7],
                      }}
                      transition={{
                        duration: bar.duration,
                        repeat: Infinity,
                        ease: "easeInOut",
                        delay: i * 0.08,
                      }}
                    />
                  ))}
                </motion.div>
              )}
            </AnimatePresence>

            {enableVoice && (
              <button
                type="button"
                onClick={toggleListening}
                disabled={disabled}
                title={isListening ? "Stop voice input" : "Dictate with voice"}
                aria-label={isListening ? "Stop voice input" : "Dictate with voice"}
                className={`shrink-0 cursor-pointer rounded-xl p-2 transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-50 ${
                  isListening
                    ? "animate-pulse bg-red-500 text-white shadow-[0_0_12px_rgba(239,68,68,0.45)]"
                    : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                }`}
              >
                <Mic className="size-4" />
              </button>
            )}

            <button
              type="button"
              onClick={isSending ? handleCancel : () => void handleSend()}
              disabled={disabled || (!isSending && !promptText.trim())}
              title={isSending ? "Click to cancel (Thinking...)" : "Send message"}
              aria-label={isSending ? "Cancel message" : "Send message"}
              className={`flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full transition-all duration-200 ${
                isSending
                  ? "border border-amber-500/40 bg-amber-400/20 text-amber-600 shadow-[0_0_14px_rgba(245,158,11,0.25)] hover:scale-105 hover:bg-amber-400/30 active:scale-95"
                  : promptText.trim()
                    ? "bg-primary text-primary-foreground shadow-sm hover:scale-105 active:scale-95"
                    : "bg-secondary text-muted-foreground/50 cursor-not-allowed"
              }`}
            >
              {isSending ? (
                <Brain className="size-4 animate-spin text-amber-600" />
              ) : (
                <ArrowUp className="size-4" />
              )}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

export default AiMascotInput;
