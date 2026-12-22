"use client";

import { useEffect } from "react";

/** Hides the portal sidebar while mounted (distraction-free course player). */
export function FocusMode() {
  useEffect(() => {
    document.body.dataset.focus = "true";
    return () => {
      delete document.body.dataset.focus;
    };
  }, []);
  return null;
}
