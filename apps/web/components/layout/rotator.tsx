"use client";

import { useEffect, useState } from "react";

/** Typewriter that cycles through `words`, one character per 120ms. */
export function Rotator({ words, className }: { words: string[]; className?: string }) {
  const [{ word, length, erasing }, set] = useState({ word: 0, length: words[0].length, erasing: false });

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const full = !erasing && length === words[word].length;
    const timer = setTimeout(
      () => {
        if (full) set({ word, length, erasing: true });
        else if (erasing && length === 0) set({ word: (word + 1) % words.length, length: 0, erasing: false });
        else set({ word, length: length + (erasing ? -1 : 1), erasing });
      },
      full ? 1800 : 120,
    );
    return () => clearTimeout(timer);
  }, [words, word, length, erasing]);

  return (
    <>
      <span className="sr-only">{words[0]}</span>
      <span aria-hidden className={className}>
        {words[word].slice(0, length)}
        <span className="caret" />
      </span>
    </>
  );
}
