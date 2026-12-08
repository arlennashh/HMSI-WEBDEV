"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

let registered = false;

export function GsapScrollAnimator() {
  const pathname = usePathname();

  useEffect(() => {
    if (pathname.startsWith("/login")) {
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

    let ctx: gsap.Context | null = null;
    let rafId = 0;
    let refreshTimer = 0;
    let initialized = false;

    const setupAnimations = (): boolean => {
      // Wait while Next.js App Router is streaming Suspense fallback (loading.tsx)
      if (mainEl.querySelector('[aria-busy="true"]')) {
        return false;
      }

      const allSections = Array.from(mainEl.querySelectorAll<HTMLElement>("section"));
      const sections = allSections.filter((s) => !s.dataset.gsapRoute);
      const rawPortal = mainEl.querySelector<HTMLElement>('[data-allow-copy="true"]');
      const portalRoot =
        rawPortal && !rawPortal.dataset.gsapRoute ? rawPortal : null;

      if (sections.length === 0 && !portalRoot) {
        return false;
      }

      if (initialized) {
        return true;
      }
      initialized = true;

      sections.forEach((s) => {
        s.dataset.gsapRoute = pathname;
      });
      if (portalRoot) {
        portalRoot.dataset.gsapRoute = pathname;
      }

      if (ctx) {
        ctx.revert();
      }

      ctx = gsap.context(() => {
        const vh = window.innerHeight || 800;

        // 1. Home Hero entrance stagger
        const heroItems = mainEl.querySelectorAll<HTMLElement>('[data-gsap="hero-item"]');
        if (heroItems.length > 0) {
          gsap.fromTo(
            heroItems,
            { y: 22, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.68,
              stagger: 0.08,
              ease: "power3.out",
              clearProps: "transform,opacity",
            }
          );
        }

        // 2. Home Hero showcase card entrance + subtle desktop scroll parallax
        const heroMedia = mainEl.querySelector<HTMLElement>('[data-gsap="hero-media"]');
        if (heroMedia) {
          gsap.fromTo(
            heroMedia,
            { y: 28, scale: 0.965, opacity: 0 },
            {
              y: 0,
              scale: 1,
              opacity: 1,
              duration: 0.8,
              delay: 0.12,
              ease: "power3.out",
              clearProps: "transform,opacity",
            }
          );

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

        // 3. PageHero & Section reveals (handles both above-the-fold stagger and ScrollTrigger)
        let aboveFoldOrder = 0;
        sections.forEach((section, index) => {
          if (section.querySelector('[data-gsap="hero-item"]')) return;

          const rect = section.getBoundingClientRect();
          const isInitiallyVisible = rect.top < vh * 0.88;

          if (index === 0 && heroItems.length === 0) {
            gsap.fromTo(
              section,
              { y: 20, opacity: 0 },
              {
                y: 0,
                opacity: 1,
                duration: 0.58,
                ease: "power3.out",
                clearProps: "transform,opacity",
              }
            );
            aboveFoldOrder += 1;
            return;
          }

          const cards = Array.from(
            section.querySelectorAll<HTMLElement>(".grid > *")
          ).filter(
            (child): child is HTMLElement =>
              child instanceof HTMLElement &&
              (child.classList.contains("liquid-glass") ||
                child.classList.contains("liquid-glass-strong") ||
                child.classList.contains("liquid-glass-purple") ||
                child.classList.contains("liquid-glass-subtle") ||
                child.tagName === "ARTICLE" ||
                child.tagName === "A" ||
                child.tagName === "BUTTON")
          );

          if (isInitiallyVisible) {
            const baseDelay = Math.min(0.12 + aboveFoldOrder * 0.09, 0.3);
            aboveFoldOrder += 1;

            gsap.fromTo(
              section,
              { y: 26, opacity: 0 },
              {
                y: 0,
                opacity: 1,
                duration: 0.68,
                delay: baseDelay,
                ease: "power3.out",
                clearProps: "transform,opacity",
              }
            );

            if (cards.length >= 2) {
              gsap.fromTo(
                cards,
                { y: 22, scale: 0.985, opacity: 0 },
                {
                  y: 0,
                  scale: 1,
                  opacity: 1,
                  duration: 0.6,
                  delay: baseDelay + 0.06,
                  stagger: 0.065,
                  ease: "power2.out",
                  clearProps: "transform,opacity",
                }
              );
            }
          } else {
            gsap.fromTo(
              section,
              { y: 32, opacity: 0 },
              {
                y: 0,
                opacity: 1,
                duration: 0.72,
                ease: "power3.out",
                clearProps: "transform,opacity",
                scrollTrigger: {
                  trigger: section,
                  start: "top 88%",
                  once: true,
                },
              }
            );

            if (cards.length >= 2) {
              gsap.fromTo(
                cards,
                { y: 26, scale: 0.985, opacity: 0 },
                {
                  y: 0,
                  scale: 1,
                  opacity: 1,
                  duration: 0.62,
                  stagger: 0.07,
                  ease: "power2.out",
                  clearProps: "transform,opacity",
                  scrollTrigger: {
                    trigger: section,
                    start: "top 86%",
                    once: true,
                  },
                }
              );
            }
          }
        });

        // 4. Portal workspace entrance
        if (sections.length === 0 && portalRoot) {
          gsap.fromTo(
            portalRoot,
            { y: 18, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.52,
              ease: "power3.out",
              clearProps: "transform,opacity",
            }
          );
        }

        // 5. Footer reveal on scroll
        const footerEl = document.querySelector("footer");
        if (footerEl) {
          gsap.fromTo(
            footerEl,
            { y: 24, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.65,
              ease: "power2.out",
              clearProps: "transform,opacity",
              scrollTrigger: {
                trigger: footerEl,
                start: "top 94%",
                once: true,
              },
            }
          );
        }

        ScrollTrigger.refresh();
      }, document.body);

      refreshTimer = window.setTimeout(() => {
        ScrollTrigger.refresh();
      }, 220);

      return true;
    };

    let observer: MutationObserver | null = null;

    rafId = window.requestAnimationFrame(() => {
      if (!setupAnimations()) {
        // Observe <main> until loading.tsx finishes streaming the real Server Component page
        observer = new MutationObserver(() => {
          if (setupAnimations()) {
            observer?.disconnect();
            observer = null;
          }
        });
        observer.observe(mainEl, { childList: true, subtree: true });
      }
    });

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(refreshTimer);
      observer?.disconnect();
      ctx?.revert();
    };
  }, [pathname]);

  return null;
}
