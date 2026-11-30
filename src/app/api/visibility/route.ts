import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  DEFAULT_SITE_VISIBILITY,
  readDb,
  writeDb,
  type SiteVisibilityConfig,
} from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const db = await readDb();
  return NextResponse.json(
    { visibility: db.siteVisibility ?? DEFAULT_SITE_VISIBILITY },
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
      { error: "Hanya Superadmin yang dapat mengatur visibilitas halaman website." },
      { status: 403 }
    );
  }

  try {
    const body = (await request.json()) as Partial<SiteVisibilityConfig>;
    const db = await readDb();
    const current = db.siteVisibility ?? DEFAULT_SITE_VISIBILITY;

    const nextMsg =
      typeof body.hiddenMessage === "string" && body.hiddenMessage.trim()
        ? body.hiddenMessage.trim().slice(0, 400)
        : current.hiddenMessage || DEFAULT_SITE_VISIBILITY.hiddenMessage;

    const updated: SiteVisibilityConfig = {
      hideTentang:
        typeof body.hideTentang === "boolean"
          ? body.hideTentang
          : current.hideTentang,
      hideBidang:
        typeof body.hideBidang === "boolean"
          ? body.hideBidang
          : current.hideBidang,
      hideProker:
        typeof body.hideProker === "boolean"
          ? body.hideProker
          : current.hideProker,
      hideBerita:
        typeof body.hideBerita === "boolean"
          ? body.hideBerita
          : current.hideBerita,
      hideGaleri:
        typeof body.hideGaleri === "boolean"
          ? body.hideGaleri
          : current.hideGaleri,
      hideMerch:
        typeof body.hideMerch === "boolean"
          ? body.hideMerch
          : current.hideMerch,
      hideSertifikat:
        typeof body.hideSertifikat === "boolean"
          ? body.hideSertifikat
          : current.hideSertifikat,
      hideAspirasi:
        typeof body.hideAspirasi === "boolean"
          ? body.hideAspirasi
          : current.hideAspirasi,
      hideKontak:
        typeof body.hideKontak === "boolean"
          ? body.hideKontak
          : current.hideKontak,
      hiddenMessage: nextMsg,
      updatedBy: user.nama,
      updatedAt: new Date().toISOString(),
    };

    db.siteVisibility = updated;
    await writeDb(db);

    return NextResponse.json({ ok: true, visibility: updated });
  } catch {
    return NextResponse.json(
      { error: "Gagal menyimpan pengaturan visibilitas website." },
      { status: 500 }
    );
  }
}
