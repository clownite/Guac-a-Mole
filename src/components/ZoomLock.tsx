"use client";

import { useEffect } from "react";

export function ZoomLock() {
  useEffect(() => {
    const block = (event: Event) => event.preventDefault();
    const hold = (event: TouchEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (target.closest(".gb-controls, .gb-dpad, .run-canvas")) event.preventDefault();
    };
    document.addEventListener("gesturestart", block);
    document.addEventListener("gesturechange", block);
    document.addEventListener("touchstart", hold, { passive: false });
    return () => {
      document.removeEventListener("gesturestart", block);
      document.removeEventListener("gesturechange", block);
      document.removeEventListener("touchstart", hold);
    };
  }, []);
  return null;
}
