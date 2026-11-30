"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

interface ThemeContextValue {
  dark: boolean;
  toggleDark: (e?: React.MouseEvent) => void;
  setDark: (val: boolean, e?: React.MouseEvent) => void;
  lowSpecMode: boolean;
  setLowSpecMode: (val: boolean) => void;
}

interface ThemePulseState {
  id: number;
  x: number;
  y: number;
  toDark: boolean;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    return {
      dark: false,
      toggleDark: () => {},
      setDark: () => {},
      lowSpecMode: false,
      setLowSpecMode: () => {},
    };
  }
  return ctx;
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [dark, setDarkState] = useState(false);
  const [lowSpecMode, setLowSpecState] = useState(false);
  const [pulse, setPulse] = useState<ThemePulseState | null>(null);
  const pulseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const syncBrowserThemeColor = useCallback((isDark: boolean) => {
    try {
      const color = isDark ? "#090612" : "#f3efff";
      document.documentElement.style.backgroundColor = color;
      document.documentElement.style.colorScheme = isDark ? "dark" : "light";
      document.body.style.backgroundColor = color;

      // Update existing theme-color meta tags in-place (never remove React-managed head nodes)
      const existingMetas = document.querySelectorAll('meta[name="theme-color"]');
      if (existingMetas.length > 0) {
        existingMetas.forEach((el) => {
          el.setAttribute("content", color);
          el.removeAttribute("media");
        });
      } else {
        const meta = document.createElement("meta");
        meta.name = "theme-color";
        meta.content = color;
        document.head.appendChild(meta);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem("hmsi_theme");
      let isDark = false;
      if (savedTheme === "dark") {
        isDark = true;
      } else if (
        !savedTheme &&
        window.matchMedia("(prefers-color-scheme: dark)").matches
      ) {
        isDark = true;
      }
      setDarkState(isDark);
      document.documentElement.classList.toggle("dark", isDark);
      syncBrowserThemeColor(isDark);

      const nav = navigator as Navigator & { deviceMemory?: number };
      const savedLow = localStorage.getItem("hmsi_low_spec");
      const autoLow =
        (typeof nav.hardwareConcurrency === "number" && nav.hardwareConcurrency <= 4) ||
        (typeof nav.deviceMemory === "number" && nav.deviceMemory <= 4);

      const shouldLow = savedLow ? savedLow === "1" : autoLow;
      setLowSpecState(shouldLow);
      document.documentElement.classList.toggle("reduce-orbs", shouldLow);
    } catch {
      // ignore storage errors
    }

    return () => {
      if (pulseTimerRef.current) clearTimeout(pulseTimerRef.current);
    };
  }, [syncBrowserThemeColor]);

  const setDark = useCallback(
    (val: boolean, e?: React.MouseEvent) => {
      // Instant class toggle on <html> (< 4ms, zero full-screen screenshot freeze, zero * transitions)
      setDarkState(val);
      document.documentElement.classList.toggle("dark", val);
      syncBrowserThemeColor(val);
      try {
        localStorage.setItem("hmsi_theme", val ? "dark" : "light");
      } catch {
        // ignore
      }

      const prefersReduced =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      if (prefersReduced || lowSpecMode) return;

      // Pure GPU-composited radial glow pulse (opacity + transform: scale3d ONLY — 60fps zero-lag)
      const x = e ? e.clientX : window.innerWidth - 60;
      const y = e ? e.clientY : 40;
      const id = Date.now();

      setPulse({ id, x, y, toDark: val });
      if (pulseTimerRef.current) clearTimeout(pulseTimerRef.current);
      pulseTimerRef.current = setTimeout(() => {
        setPulse((prev) => (prev?.id === id ? null : prev));
      }, 320);
    },
    [lowSpecMode, syncBrowserThemeColor]
  );

  const toggleDark = useCallback(
    (e?: React.MouseEvent) => setDark(!dark, e),
    [dark, setDark]
  );

  const setLowSpecMode = useCallback((val: boolean) => {
    setLowSpecState(val);
    document.documentElement.classList.toggle("reduce-orbs", val);
    try {
      localStorage.setItem("hmsi_low_spec", val ? "1" : "0");
    } catch {
      // ignore
    }
  }, []);

  const contextValue = useMemo(
    () => ({ dark, toggleDark, setDark, lowSpecMode, setLowSpecMode }),
    [dark, toggleDark, setDark, lowSpecMode, setLowSpecMode]
  );

  return (
    <ThemeContext.Provider value={contextValue}>
      {children}
      {pulse && (
        <div
          key={pulse.id}
          aria-hidden="true"
          className="theme-pulse-veil pointer-events-none fixed inset-0 z-[9998] overflow-hidden"
        >
          <span
            className={`theme-pulse-ring absolute -ml-40 -mt-40 h-80 w-80 rounded-full ${
              pulse.toDark ? "theme-pulse-dark" : "theme-pulse-light"
            }`}
            style={{
              left: `${pulse.x}px`,
              top: `${pulse.y}px`,
            }}
          />
        </div>
      )}
    </ThemeContext.Provider>
  );
}
