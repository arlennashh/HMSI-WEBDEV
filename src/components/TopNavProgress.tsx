"use client";

import React, { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

export function TopNavProgress() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const trickleRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const failSafeRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimers = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (trickleRef.current) clearInterval(trickleRef.current);
    if (failSafeRef.current) clearTimeout(failSafeRef.current);
  };

  const stop = () => {
    clearTimers();
    setProgress(100);
    timerRef.current = setTimeout(() => {
      setVisible(false);
      setProgress(0);
    }, 160);
  };

  useEffect(() => {
    stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  useEffect(() => {
    const start = () => {
      clearTimers();
      setVisible(true);
      setProgress(32);
      trickleRef.current = setInterval(() => {
        setProgress((prev) => (prev < 88 ? prev + (90 - prev) * 0.22 : prev));
      }, 140);
      // Failsafe hide if navigation is cancelled or returns same route
      failSafeRef.current = setTimeout(() => {
        stop();
      }, 6000);
    };

    // Automatically show instant feedback on EVERY internal <a href="/..."> click
    const onGlobalClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;
      if (anchor.target && anchor.target !== "_self") return;
      if (anchor.hasAttribute("download")) return;

      const rawHref = anchor.getAttribute("href") || "";
      if (!rawHref.startsWith("/") || rawHref.startsWith("//")) return;

      try {
        const dest = new URL(anchor.href, window.location.origin);
        if (dest.origin !== window.location.origin) return;
        if (dest.pathname === window.location.pathname && dest.search === window.location.search) {
          return;
        }
        start();
      } catch {
        // ignore invalid href
      }
    };

    window.addEventListener("hmsi-nav-start", start);
    document.addEventListener("click", onGlobalClick, true);
    return () => {
      window.removeEventListener("hmsi-nav-start", start);
      document.removeEventListener("click", onGlobalClick, true);
      clearTimers();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed left-0 right-0 top-0 z-[9999] h-[3px] bg-transparent"
    >
      <div
        className="h-full bg-gradient-to-r from-violet-500 via-fuchsia-500 to-purple-600 transition-[width,opacity] duration-150 ease-out shadow-[0_0_12px_rgba(168,85,247,0.85)]"
        style={{ width: `${progress}%` }}
      />
    </div>
  );
}
