"use client";

import React, { useEffect, useRef } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { SmartImage } from "@/components/SmartImage";
import {
  buildYouTubeEmbedUrl,
  DEFAULT_HERO_MEDIA,
  extractYouTubeId,
  type HeroMediaConfig,
} from "@/data/heroMedia";
import { siteConfig } from "@/data/site";

interface HeroMediaShowcaseProps {
  media: HeroMediaConfig;
  hideProker?: boolean;
  previewMode?: boolean;
}

export function HeroMediaShowcase({
  media,
  hideProker = false,
  previewMode = false,
}: HeroMediaShowcaseProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const ytId =
    media.mediaType === "youtube" ? extractYouTubeId(media.url) : null;

  const isExternalCta = /^https?:\/\//i.test(media.ctaHref || "");
  const effectiveHideProker =
    hideProker && (media.ctaHref || "").startsWith("/proker");

  const overlayEyebrow = effectiveHideProker
    ? `Portal Resmi · ${siteConfig.shortCampus}`
    : media.eyebrow || DEFAULT_HERO_MEDIA.eyebrow;

  const overlayTitle = effectiveHideProker
    ? `${siteConfig.fullName} ${siteConfig.cabinet}`
    : media.title || DEFAULT_HERO_MEDIA.title;

  const showCta =
    !effectiveHideProker &&
    Boolean(media.ctaLabel?.trim()) &&
    Boolean(media.ctaHref?.trim());

  // Sync mute, loop, and autoplay reliably across desktop, Android, and iOS Safari
  useEffect(() => {
    const el = videoRef.current;
    if (!el || media.mediaType !== "video") return;

    el.defaultMuted = media.muted;
    el.muted = media.muted;
    el.loop = media.loop;

    if (media.autoplay) {
      const playPromise = el.play();
      if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch(() => {
          // If browser blocks unmuted autoplay, fallback to muted autoplay so video never freezes
          if (!el.muted) {
            el.muted = true;
            el.play().catch(() => undefined);
          }
        });
      }
    } else {
      el.pause();
    }
  }, [media.mediaType, media.url, media.autoplay, media.muted, media.loop]);

  return (
    <div className="relative aspect-[16/10] overflow-hidden rounded-2xl bg-violet-100/40 ring-1 ring-white/80">
      {media.mediaType === "youtube" && ytId ? (
        <iframe
          key={`${ytId}-${media.autoplay}-${media.muted}-${media.loop}-${media.controls}`}
          src={buildYouTubeEmbedUrl(ytId, {
            autoplay: media.autoplay,
            muted: media.muted,
            loop: media.loop,
            controls: media.controls,
          })}
          title={media.alt || "Video HMSI USB YPKP Bandung"}
          className={`h-full w-full border-0 ${
            !media.controls && media.autoplay ? "pointer-events-none" : ""
          }`}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen={media.controls}
        />
      ) : media.mediaType === "video" && media.url ? (
        <video
          key={`${media.url}-${media.controls}-${media.autoplay}-${media.muted}-${media.loop}`}
          ref={videoRef}
          src={media.url}
          poster={media.posterUrl || undefined}
          autoPlay={media.autoplay}
          muted={media.muted}
          loop={media.loop}
          controls={media.controls}
          controlsList={
            media.controls ? "nodownload" : "nodownload nofullscreen noremoteplayback"
          }
          disablePictureInPicture={!media.controls}
          disableRemotePlayback={!media.controls}
          playsInline
          className={`h-full w-full object-cover ${
            !media.controls ? "pointer-events-none" : ""
          }`}
        />
      ) : (
        <SmartImage
          src={media.url || DEFAULT_HERO_MEDIA.url}
          alt={media.alt || DEFAULT_HERO_MEDIA.alt}
          fill
          priority={!previewMode}
          sizes="(max-width: 1024px) 100vw, 50vw"
          className="object-cover"
        />
      )}

      {media.showOverlay && media.mediaType !== "youtube" && (
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-violet-950/60 via-transparent to-transparent" />
      )}

      {media.showOverlay && (
        <div className="pointer-events-none absolute bottom-3 left-3 right-3 sm:bottom-3.5 sm:left-3.5 sm:right-3.5 z-10 flex flex-wrap items-end justify-between gap-2.5">
          <div className="pointer-events-auto min-w-0 max-w-full rounded-2xl border border-white/30 bg-violet-950/80 px-3.5 py-2 sm:px-4 sm:py-2.5 text-white shadow-lg backdrop-blur-sm">
            {overlayEyebrow && (
              <p className="truncate font-mono text-[10px] uppercase tracking-wider text-violet-200">
                {overlayEyebrow}
              </p>
            )}
            {overlayTitle && (
              <p className="mt-0.5 truncate text-xs sm:text-sm font-semibold">{overlayTitle}</p>
            )}
          </div>
          {showCta &&
            (previewMode ? (
              <span className="pointer-events-auto btn-purple-glass inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 sm:px-3.5 sm:py-2 text-[11px] sm:text-xs font-semibold shadow-lg">
                {media.ctaLabel}
                <ChevronRight className="h-3.5 w-3.5" />
              </span>
            ) : isExternalCta ? (
              <a
                href={media.ctaHref}
                target="_blank"
                rel="noopener noreferrer"
                className="pointer-events-auto btn-purple-glass inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 sm:px-3.5 sm:py-2 text-[11px] sm:text-xs font-semibold shadow-lg"
              >
                {media.ctaLabel}
                <ChevronRight className="h-3.5 w-3.5" />
              </a>
            ) : (
              <Link
                href={media.ctaHref}
                className="pointer-events-auto btn-purple-glass inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 sm:px-3.5 sm:py-2 text-[11px] sm:text-xs font-semibold shadow-lg"
              >
                {media.ctaLabel}
                <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            ))}
        </div>
      )}
    </div>
  );
}
