"use client";

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  icon?: React.ReactNode;
}

interface LiquidSegmentedControlProps<T extends string> {
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel?: string;
  /** Fill container width proportionally on mobile (great for 3-4 short options like Proker status) */
  stretchMobile?: boolean;
  className?: string;
}

export function LiquidSegmentedControl<T extends string>({
  options,
  value,
  onChange,
  ariaLabel = "Filter",
  stretchMobile = false,
  className = "",
}: LiquidSegmentedControlProps<T>) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const btnRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [pill, setPill] = useState<{ x: number; w: number; ready: boolean }>({
    x: 0,
    w: 0,
    ready: false,
  });

  const activeIdx = Math.max(
    0,
    options.findIndex((o) => o.value === value)
  );

  const labelsKey = options.map((o) => `${o.value}:${o.label}`).join("|");

  const measure = useCallback(() => {
    const el = btnRefs.current[activeIdx];
    if (!el) return;
    setPill({
      x: el.offsetLeft,
      w: el.offsetWidth,
      ready: true,
    });
  }, [activeIdx]);

  useLayoutEffect(() => {
    measure();
  }, [measure, labelsKey]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    const ro = new ResizeObserver(() => measure());
    ro.observe(track);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [measure]);

  const handleSelect = (optValue: T, idx: number) => {
    if (optValue !== value) {
      onChange(optValue);
    }
    const el = btnRefs.current[idx];
    const track = trackRef.current;
    const scroller = track?.parentElement;
    if (el && scroller && scroller.scrollWidth > scroller.clientWidth) {
      requestAnimationFrame(() => {
        const elRect = el.getBoundingClientRect();
        const scRect = scroller.getBoundingClientRect();
        if (elRect.left < scRect.left || elRect.right > scRect.right) {
          el.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
        }
      });
    }
  };

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`max-w-full overflow-x-auto no-scrollbar rounded-full macos-segmented p-1 ${
        stretchMobile ? "w-full lg:w-auto" : "inline-flex"
      } ${className}`}
    >
      <div
        ref={trackRef}
        className={`relative flex items-center gap-0.5 ${
          stretchMobile ? "w-full lg:w-auto" : "w-max"
        }`}
      >
        {/* Sliding Liquid Glass Lens */}
        <span
          aria-hidden="true"
          className="liquid-lens pointer-events-none absolute bottom-0 top-0 left-0 rounded-full"
          style={{
            width: pill.w,
            transform: `translate3d(${pill.x}px, 0, 0)`,
            opacity: pill.ready ? 1 : 0,
          }}
        />

        {options.map((opt, idx) => {
          const active = opt.value === value;
          return (
            <button
              key={opt.value}
              ref={(el) => {
                btnRefs.current[idx] = el;
              }}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => handleSelect(opt.value, idx)}
              className={`relative z-10 inline-flex select-none items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 sm:px-3.5 py-1.5 text-[11.5px] sm:text-xs font-semibold text-center transition-colors duration-150 ${
                stretchMobile ? "flex-auto lg:flex-none" : "shrink-0"
              } ${
                active
                  ? "text-violet-900 dark-lens-active"
                  : "text-slate-600 hover:text-violet-800"
              }`}
            >
              <span className="pointer-events-none inline-flex items-center gap-1.5">
                {opt.icon}
                <span>{opt.label}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
