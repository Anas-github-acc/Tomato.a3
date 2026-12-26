"use client";

import { useRef, useState } from "react";
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from "motion/react";
import { Scooter } from "@/components/brand/scooter";
import { Restaurant } from "@/components/brand/restaurant";
import { House } from "@/components/brand/house";

const START = 5;
const END = 90;

const MILESTONES = [
  { top: 10, Icon: Restaurant },
  { top: 55, Icon: Pizza },
  { top: 90, Icon: House },
];

// Scroll progress at which the scooter draws level with each milestone.
const THRESHOLDS = MILESTONES.map((m) => Math.min((m.top - START) / (END - START), 0.99));

export function ScrollJourney() {
  const { scrollYProgress } = useScroll();
  const y = useTransform(scrollYProgress, [0, 1], [`${START}vh`, `${END}vh`]);
  const reduced = useReducedMotion();
  const [flash, setFlash] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useMotionValueEvent(scrollYProgress, "change", (latest) => {
    const prev = scrollYProgress.getPrevious() ?? 0;
    const hit = THRESHOLDS.findIndex((t) => (prev - t) * (latest - t) <= 0 && prev !== latest);
    if (hit === -1) return;
    setFlash(hit);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setFlash(null), 700);
  });

  return (
    <div className="pointer-events-none fixed bottom-0 top-14 right-4 z-30 hidden w-24 lg:block" aria-hidden>
      <svg className="absolute inset-0 h-full w-full text-muted-foreground">
        <line x1="60" y1="0" x2="60" y2="100%" stroke="currentColor" strokeOpacity={0.5} strokeDasharray="4 8" />
      </svg>

      {MILESTONES.map(({ top, Icon }, i) => (
        <div
          key={top}
          className={`absolute left-[64px] -translate-y-1/2 transition-colors duration-300 ${
            flash === i ? "text-accent" : "text-muted-foreground/60"
          }`}
          style={{ top: `${top}%` }}
        >
          <Icon className="h-8 w-8" />
        </div>
      ))}

      <motion.div className="absolute left-0 top-0 -mt-5 text-foreground" style={{ y }}>
        <motion.div
          animate={reduced ? undefined : { y: [0, -4, 0] }}
          transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
        >
          <Scooter className="h-10 w-[60px]" />
        </motion.div>
      </motion.div>
    </div>
  );
}

function Pizza({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth={4} strokeLinecap="round" className={className}>
      <circle cx="50" cy="50" r="40" />
      <path d="M50 50V10M50 50l35 20M50 50L15 70" />
      <circle cx="31" cy="37" r="5" />
      <circle cx="69" cy="37" r="5" />
      <circle cx="50" cy="72" r="5" />
    </svg>
  );
}
