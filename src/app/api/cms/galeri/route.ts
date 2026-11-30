import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { readDb, writeDb } from "@/lib/db";
import type { GalleryCategory, GalleryItem } from "@/data/gallery";

export async function GET() {
  const db = await readDb();
  if (db.siteVisibility?.hideGaleri) {
    const user = await getCurrentUser();
    if (!user || user.role === "calon_pengurus") {
      return NextResponse.json({ gallery: [], hidden: true });
    }
  }
  return NextResponse.json({ gallery: db.gallery });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "superadmin") {
    return NextResponse.json(
      { error: "Hanya Superadmin yang dapat menambahkan foto galeri." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const title = String(body?.title || "").trim();
    const image = String(body?.image || "").trim();
    if (!title || !image) {
      return NextResponse.json(
        { error: "Judul dan gambar galeri wajib diisi." },
        { status: 400 }
      );
    }

    const item: GalleryItem = {
      id: `gal-${Date.now()}`,
      title,
      category: (body?.category || "PSDM & Akademik") as Exclude<
        GalleryCategory,
        "Semua"
      >,
      date: String(body?.date || "Periode 2026–2027").trim(),
      location: String(body?.location || "USB YPKP Bandung").trim(),
      image,
      caption: String(body?.caption || title).trim(),
      span: body?.span === "wide" ? "wide" : "normal",
    };

    const db = await readDb();
    db.gallery.unshift(item);
    await writeDb(db);
    return NextResponse.json({ ok: true, item }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Gagal menambahkan galeri." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "superadmin") {
    return NextResponse.json(
      { error: "Hanya Superadmin yang dapat mengedit galeri." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const id = String(body?.id || "").trim();
    const db = await readDb();
    const idx = db.gallery.findIndex((g) => g.id === id);
    if (idx === -1) {
      return NextResponse.json({ error: "Item galeri tidak ditemukan." }, { status: 404 });
    }

    const current = db.gallery[idx];
    db.gallery[idx] = {
      ...current,
      title: body.title ? String(body.title).trim() : current.title,
      category: (body.category || current.category) as Exclude<
        GalleryCategory,
        "Semua"
      >,
      date: body.date ? String(body.date).trim() : current.date,
      location: body.location ? String(body.location).trim() : current.location,
      image: body.image ? String(body.image).trim() : current.image,
      caption: body.caption ? String(body.caption).trim() : current.caption,
      span: body.span === "wide" || body.span === "normal" ? body.span : current.span,
    };

    await writeDb(db);
    return NextResponse.json({ ok: true, item: db.gallery[idx] });
  } catch {
    return NextResponse.json({ error: "Gagal memperbarui galeri." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "superadmin") {
    return NextResponse.json(
      { error: "Hanya Superadmin yang dapat menghapus galeri." },
      { status: 403 }
    );
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "ID galeri wajib disertakan." }, { status: 400 });
  }

  const db = await readDb();
  db.gallery = db.gallery.filter((g) => g.id !== id);
  await writeDb(db);
  return NextResponse.json({ ok: true });
}
