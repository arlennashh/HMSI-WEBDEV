"use client";

import React, { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { motion, useScroll, useSpring, MotionConfig } from "motion/react";

let stRegistered = false;

export function SmoothScrollProvider() {
  const pathname = usePathname();
  const lenisRef = useRef<Lenis | null>(null);
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 28,
    restDelta: 0.001,
  });

  // Create one persistent Lenis instance synced with GSAP ticker & ScrollTrigger
  useEffect(() => {
    if (
      typeof window === "undefined" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    if (!stRegistered) {
      gsap.registerPlugin(ScrollTrigger);
      stRegistered = true;
    }

    const lenis = new Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.4,
      syncTouch: false,
      prevent: (node) =>
        Boolean(
          node.closest?.(
            '[data-lenis-prevent], [role="dialog"], .overflow-y-auto, .overflow-auto'
          )
        ),
    });

    lenisRef.current = lenis;
    lenis.on("scroll", ScrollTrigger.update);

    const onTick = (time: number) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      lenisRef.current = null;
      gsap.ticker.remove(onTick);
      lenis.destroy();
    };
  }, []);

  // Reset scroll position cleanly on route change without tearing down Lenis
  useEffect(() => {
    if (typeof window === "undefined") return;
    window.scrollTo(0, 0);
    lenisRef.current?.scrollTo(0, { immediate: true, force: true });
    if (stRegistered) {
      ScrollTrigger.update();
    }
  }, [pathname]);

  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        aria-hidden="true"
        style={{ scaleX }}
        className="pointer-events-none fixed left-0 right-0 top-0 z-[70] h-[2.5px] origin-left bg-gradient-to-r from-violet-600 via-fuchsia-500 to-indigo-500 opacity-85"
      />
    </MotionConfig>
  );
}
