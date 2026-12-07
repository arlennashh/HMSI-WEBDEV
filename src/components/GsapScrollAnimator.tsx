"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

let registered = false;

export function GsapScrollAnimator() {
  const pathname = usePathname();

  useEffect(() => {
    // Keep interactive dashboard & auth pages instantaneous without scroll animation delays
    if (pathname.startsWith("/portal") || pathname.startsWith("/login")) {
      return;
    }

    if (
      typeof window === "undefined" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    if (!registered) {
      gsap.registerPlugin(ScrollTrigger);
      registered = true;
    }

    const mainEl = document.querySelector("main");
    if (!mainEl) return;

    const ctx = gsap.context(() => {
      // 1. Hero entrance stagger (above the fold)
      const heroItems = mainEl.querySelectorAll<HTMLElement>('[data-gsap="hero-item"]');
      if (heroItems.length > 0) {
        gsap.from(heroItems, {
          y: 22,
          opacity: 0,
          duration: 0.68,
          stagger: 0.08,
          ease: "power3.out",
          clearProps: "transform,opacity",
        });
      }

      // 2. Hero showcase card entrance + subtle desktop scroll parallax
      const heroMedia = mainEl.querySelector<HTMLElement>('[data-gsap="hero-media"]');
      if (heroMedia) {
        gsap.from(heroMedia, {
          y: 28,
          scale: 0.965,
          opacity: 0,
          duration: 0.8,
          delay: 0.14,
          ease: "power3.out",
          clearProps: "transform,opacity",
        });

        if (window.innerWidth >= 1024) {
          gsap.to(heroMedia, {
            y: -18,
            ease: "none",
            scrollTrigger: {
              trigger: heroMedia,
              start: "top 18%",
              end: "bottom top",
              scrub: 0.8,
            },
          });
        }
      }

      // 3. Scroll-triggered section reveals (skip hero section containing data-gsap="hero-item")
      const sections = Array.from(mainEl.querySelectorAll<HTMLElement>("section"));
      sections.forEach((section, index) => {
        if (section.querySelector('[data-gsap="hero-item"]')) return;
        // Skip first PageHero banner so above-the-fold title renders immediately
        if (index === 0 && heroItems.length === 0) {
          gsap.from(section, {
            y: 18,
            opacity: 0,
            duration: 0.55,
            ease: "power2.out",
            clearProps: "transform,opacity",
          });
          return;
        }

        gsap.from(section, {
          y: 30,
          opacity: 0,
          duration: 0.72,
          ease: "power3.out",
          clearProps: "transform,opacity",
          scrollTrigger: {
            trigger: section,
            start: "top 88%",
            once: true,
          },
        });

        // 4. Staggered card grids inside each section
        const grids = section.querySelectorAll<HTMLElement>(".grid");
        grids.forEach((grid) => {
          const cards = Array.from(grid.children).filter((child): child is HTMLElement =>
            child instanceof HTMLElement &&
            (child.classList.contains("liquid-glass") ||
              child.classList.contains("liquid-glass-strong") ||
              child.tagName === "ARTICLE" ||
              child.tagName === "A")
          );

          if (cards.length >= 2) {
            gsap.from(cards, {
              y: 26,
              scale: 0.985,
              opacity: 0,
              duration: 0.62,
              stagger: 0.075,
              ease: "power2.out",
              clearProps: "transform,opacity",
              scrollTrigger: {
                trigger: grid,
                start: "top 86%",
                once: true,
              },
            });
          }
        });
      });

      // 5. Footer reveal on scroll
      const footerEl = document.querySelector("footer");
      if (footerEl) {
        gsap.from(footerEl, {
          y: 24,
          opacity: 0,
          duration: 0.65,
          ease: "power2.out",
          clearProps: "transform,opacity",
          scrollTrigger: {
            trigger: footerEl,
            start: "top 92%",
            once: true,
          },
        });
      }

      ScrollTrigger.refresh();
    }, document.body);

    return () => {
      ctx.revert();
    };
  }, [pathname]);

  return null;
}
