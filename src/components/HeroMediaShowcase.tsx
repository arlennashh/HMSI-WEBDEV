"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { ChevronRight, Pause, Play, Volume2, VolumeX } from "lucide-react";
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
  const [isMuted, setIsMuted] = useState(media.muted);
  const [isPaused, setIsPaused] = useState(!media.autoplay);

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

  const toggleMute = () => {
    if (!videoRef.current) return;
    const next = !isMuted;
    videoRef.current.muted = next;
    setIsMuted(next);
  };

  const togglePlay = () => {
    if (!videoRef.current) return;
    if (videoRef.current.paused) {
      videoRef.current.play().catch(() => undefined);
      setIsPaused(false);
    } else {
      videoRef.current.pause();
      setIsPaused(true);
    }
  };

  return (
    <div className="relative aspect-[16/10] overflow-hidden rounded-2xl bg-violet-100/40 ring-1 ring-white/80">
      {media.mediaType === "youtube" && ytId ? (
        <iframe
          src={buildYouTubeEmbedUrl(ytId, {
            autoplay: media.autoplay,
            muted: media.muted,
            loop: media.loop,
            controls: media.controls,
          })}
          title={media.alt || "Video HMSI USB YPKP Bandung"}
          className="h-full w-full border-0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
        />
      ) : media.mediaType === "video" && media.url ? (
        <>
          <video
            key={`${media.url}-${media.autoplay}-${media.loop}-${media.controls}`}
            ref={videoRef}
            src={media.url}
            poster={media.posterUrl || undefined}
            autoPlay={media.autoplay}
            muted={media.autoplay ? true : isMuted}
            loop={media.loop}
            controls={media.controls}
            playsInline
            onPlay={() => setIsPaused(false)}
            onPause={() => setIsPaused(true)}
            className="h-full w-full object-cover"
          />
          {!media.controls && (
            <div className="absolute right-3 top-3 z-20 flex items-center gap-1.5">
              <button
                type="button"
                onClick={togglePlay}
                aria-label={isPaused ? "Putar video" : "Jeda video"}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/40 bg-violet-950/65 text-white backdrop-blur-md transition hover:bg-violet-950/85"
              >
                {isPaused ? (
                  <Play className="h-3.5 w-3.5 translate-x-[0.5px]" />
                ) : (
                  <Pause className="h-3.5 w-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={toggleMute}
                aria-label={isMuted ? "Aktifkan suara" : "Bisukan suara"}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/40 bg-violet-950/65 text-white backdrop-blur-md transition hover:bg-violet-950/85"
              >
                {isMuted ? (
                  <VolumeX className="h-3.5 w-3.5" />
                ) : (
                  <Volume2 className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
          )}
        </>
      ) : (
        <img
          src={media.url || DEFAULT_HERO_MEDIA.url}
          alt={media.alt || DEFAULT_HERO_MEDIA.alt}
          className="h-full w-full object-cover"
        />
      )}

      {media.showOverlay && media.mediaType !== "youtube" && (
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-violet-950/60 via-transparent to-transparent" />
      )}

      {media.showOverlay && (
        <div className="pointer-events-none absolute bottom-3.5 left-3.5 right-3.5 z-10 flex items-end justify-between gap-3">
          <div className="pointer-events-auto rounded-2xl border border-white/30 bg-violet-950/75 px-4 py-2.5 text-white shadow-lg backdrop-blur-sm">
            {overlayEyebrow && (
              <p className="font-mono text-[10px] uppercase tracking-wider text-violet-200">
                {overlayEyebrow}
              </p>
            )}
            {overlayTitle && (
              <p className="mt-0.5 text-sm font-semibold">{overlayTitle}</p>
            )}
          </div>
          {showCta &&
            (previewMode ? (
              <span className="pointer-events-auto hidden sm:inline-flex shrink-0 items-center gap-1 rounded-full border border-white/70 bg-white/92 px-3.5 py-2 text-xs font-semibold text-violet-900">
                {media.ctaLabel}
                <ChevronRight className="h-3.5 w-3.5" />
              </span>
            ) : isExternalCta ? (
              <a
                href={media.ctaHref}
                target="_blank"
                rel="noopener noreferrer"
                className="pointer-events-auto hidden sm:inline-flex shrink-0 items-center gap-1 rounded-full border border-white/70 bg-white/92 px-3.5 py-2 text-xs font-semibold text-violet-900 transition-colors hover:bg-white"
              >
                {media.ctaLabel}
                <ChevronRight className="h-3.5 w-3.5" />
              </a>
            ) : (
              <Link
                href={media.ctaHref}
                className="pointer-events-auto hidden sm:inline-flex shrink-0 items-center gap-1 rounded-full border border-white/70 bg-white/92 px-3.5 py-2 text-xs font-semibold text-violet-900 transition-colors hover:bg-white"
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
