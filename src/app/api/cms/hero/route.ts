import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  DEFAULT_HERO_MEDIA,
  readDb,
  writeDb,
  type HeroMediaConfig,
} from "@/lib/db";
import { extractYouTubeId } from "@/data/heroMedia";

export const dynamic = "force-dynamic";

function isSafeHref(href: string): boolean {
  const trimmed = href.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("/")) return true;
  if (/^https?:\/\//i.test(trimmed)) return true;
  return false;
}

function isSafeMediaUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("/")) return true;
  if (/^https?:\/\//i.test(trimmed)) return true;
  if (/^data:image\/(jpeg|png|webp|gif);base64,/i.test(trimmed)) return true;
  return false;
}

export async function GET() {
  const db = await readDb();
  return NextResponse.json(
    { heroMedia: db.heroMedia ?? DEFAULT_HERO_MEDIA },
    {
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    }
  );
}

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "superadmin") {
    return NextResponse.json(
      { error: "Hanya Superadmin yang dapat mengubah foto/video halaman utama." },
      { status: 403 }
    );
  }

  try {
    const body = (await request.json()) as Partial<HeroMediaConfig> & {
      reset?: boolean;
    };
    const db = await readDb();

    if (body.reset) {
      const resetConfig: HeroMediaConfig = {
        ...DEFAULT_HERO_MEDIA,
        updatedBy: user.nama,
        updatedAt: new Date().toISOString(),
      };
      db.heroMedia = resetConfig;
      await writeDb(db);
      return NextResponse.json({ ok: true, heroMedia: resetConfig });
    }

    const current = db.heroMedia ?? DEFAULT_HERO_MEDIA;
    const mediaType =
      body.mediaType === "video" ||
      body.mediaType === "youtube" ||
      body.mediaType === "image"
        ? body.mediaType
        : current.mediaType;

    const rawUrl =
      typeof body.url === "string" ? body.url.trim() : current.url;

    if (!rawUrl) {
      return NextResponse.json(
        { error: "URL atau file media tidak boleh kosong." },
        { status: 400 }
      );
    }

    if (mediaType === "youtube") {
      const ytId = extractYouTubeId(rawUrl);
      if (!ytId) {
        return NextResponse.json(
          {
            error:
              "Link YouTube tidak valid. Gunakan format https://youtu.be/... atau https://www.youtube.com/watch?v=...",
          },
          { status: 400 }
        );
      }
    } else if (!isSafeMediaUrl(rawUrl)) {
      return NextResponse.json(
        {
          error:
            "URL media harus berupa path internal (/...) atau URL https:// yang valid.",
        },
        { status: 400 }
      );
    }

    const rawPoster =
      typeof body.posterUrl === "string"
        ? body.posterUrl.trim()
        : current.posterUrl;
    if (rawPoster && !isSafeMediaUrl(rawPoster)) {
      return NextResponse.json(
        { error: "URL thumbnail/poster video tidak valid." },
        { status: 400 }
      );
    }

    const rawCtaHref =
      typeof body.ctaHref === "string" && body.ctaHref.trim()
        ? body.ctaHref.trim()
        : current.ctaHref;
    const safeCtaHref = isSafeHref(rawCtaHref)
      ? rawCtaHref
      : DEFAULT_HERO_MEDIA.ctaHref;

    const updated: HeroMediaConfig = {
      mediaType,
      url: rawUrl,
      posterUrl: rawPoster,
      alt:
        typeof body.alt === "string" && body.alt.trim()
          ? body.alt.trim().slice(0, 200)
          : current.alt || DEFAULT_HERO_MEDIA.alt,
      showOverlay:
        typeof body.showOverlay === "boolean"
          ? body.showOverlay
          : current.showOverlay,
      eyebrow:
        typeof body.eyebrow === "string"
          ? body.eyebrow.trim().slice(0, 80)
          : current.eyebrow,
      title:
        typeof body.title === "string"
          ? body.title.trim().slice(0, 140)
          : current.title,
      ctaLabel:
        typeof body.ctaLabel === "string"
          ? body.ctaLabel.trim().slice(0, 40)
          : current.ctaLabel,
      ctaHref: safeCtaHref,
      autoplay:
        typeof body.autoplay === "boolean" ? body.autoplay : current.autoplay,
      muted: typeof body.muted === "boolean" ? body.muted : current.muted,
      loop: typeof body.loop === "boolean" ? body.loop : current.loop,
      controls:
        typeof body.controls === "boolean" ? body.controls : current.controls,
      updatedBy: user.nama,
      updatedAt: new Date().toISOString(),
    };

    db.heroMedia = updated;
    await writeDb(db);

    return NextResponse.json({ ok: true, heroMedia: updated });
  } catch {
    return NextResponse.json(
      { error: "Gagal menyimpan pengaturan media halaman utama." },
      { status: 500 }
    );
  }
}
