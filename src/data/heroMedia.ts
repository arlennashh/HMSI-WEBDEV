export type HeroMediaType = "image" | "video" | "youtube";

export interface HeroMediaConfig {
  mediaType: HeroMediaType;
  url: string;
  posterUrl: string;
  alt: string;
  showOverlay: boolean;
  eyebrow: string;
  title: string;
  ctaLabel: string;
  ctaHref: string;
  autoplay: boolean;
  muted: boolean;
  loop: boolean;
  controls: boolean;
  updatedBy?: string;
  updatedAt?: string;
}

export const DEFAULT_HERO_MEDIA: HeroMediaConfig = {
  mediaType: "image",
  url: "/images/hero-hmsi.jpg",
  posterUrl: "/images/hero-hmsi.jpg",
  alt: "Kolaborasi mahasiswa Himpunan Mahasiswa Sistem Informasi USB YPKP Bandung",
  showOverlay: true,
  eyebrow: "Agenda Terdekat · PSDM",
  title: "Pelatihan & Workshop Kompetensi SI 2026",
  ctaLabel: "Detail",
  ctaHref: "/proker",
  autoplay: true,
  muted: true,
  loop: true,
  controls: false,
};

/**
 * Extract 11-character YouTube video ID from common YouTube URL formats
 * (watch?v=, youtu.be/, shorts/, embed/) or raw ID.
 */
export function extractYouTubeId(input: string): string | null {
  const raw = (input || "").trim();
  if (!raw) return null;

  if (/^[a-zA-Z0-9_-]{11}$/.test(raw)) {
    return raw;
  }

  try {
    const parsed = new URL(raw);
    const host = parsed.hostname.replace(/^www\./, "").toLowerCase();

    if (host === "youtu.be") {
      const id = parsed.pathname.split("/").filter(Boolean)[0];
      return id && /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }

    if (
      host === "youtube.com" ||
      host === "m.youtube.com" ||
      host === "youtube-nocookie.com"
    ) {
      const vParam = parsed.searchParams.get("v");
      if (vParam && /^[a-zA-Z0-9_-]{11}$/.test(vParam)) return vParam;

      const segments = parsed.pathname.split("/").filter(Boolean);
      const markerIdx = segments.findIndex((s) =>
        ["embed", "shorts", "live", "v"].includes(s)
      );
      if (markerIdx >= 0 && segments[markerIdx + 1]) {
        const candidate = segments[markerIdx + 1];
        return /^[a-zA-Z0-9_-]{11}$/.test(candidate) ? candidate : null;
      }
    }
  } catch {
    // not a valid URL
  }

  return null;
}

export function buildYouTubeEmbedUrl(
  videoId: string,
  options: { autoplay: boolean; muted: boolean; loop: boolean; controls: boolean }
): string {
  const params = new URLSearchParams();
  params.set("rel", "0");
  params.set("modestbranding", "1");
  params.set("playsinline", "1");
  if (options.autoplay) params.set("autoplay", "1");
  if (options.muted || options.autoplay) params.set("mute", "1");
  if (options.loop) {
    params.set("loop", "1");
    params.set("playlist", videoId);
  }
  params.set("controls", options.controls ? "1" : "0");
  return `https://www.youtube-nocookie.com/embed/${videoId}?${params.toString()}`;
}
