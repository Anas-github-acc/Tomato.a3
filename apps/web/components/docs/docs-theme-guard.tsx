"use client";

import { useLayoutEffect } from "react";

/**
 * Applies `.dark` to <html> only while browsing /docs (so portaled dialogs like
 * Fumadocs Search inherit dark tokens) and restores light mode on unmount.
 */
export function DocsThemeGuard() {
  useLayoutEffect(() => {
    const html = document.documentElement;
    html.classList.remove("light");
    html.classList.add("dark");
    html.style.colorScheme = "dark";

    return () => {
      html.classList.remove("dark");
      html.classList.add("light");
      html.style.colorScheme = "light";
    };
  }, []);

  return null;
}
