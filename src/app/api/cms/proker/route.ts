import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { readDb, writeDb } from "@/lib/db";
import type { Program, ProgramStatus } from "@/data/programs";

export async function GET() {
  const db = await readDb();
  if (db.siteVisibility?.hideProker) {
    const user = await getCurrentUser();
    if (!user || user.role === "calon_pengurus") {
      return NextResponse.json({ programs: [], hidden: true });
    }
  }
  return NextResponse.json({ programs: db.programs });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "superadmin") {
    return NextResponse.json(
      { error: "Hanya Superadmin yang dapat menambahkan program kerja." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const title = String(body?.title || "").trim();
    const summary = String(body?.summary || "").trim();
    if (!title || !summary) {
      return NextResponse.json(
        { error: "Judul dan ringkasan proker wajib diisi." },
        { status: 400 }
      );
    }

    const highlights = String(body?.highlights || "")
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);

    const program: Program = {
      id: `proker-${Date.now()}`,
      title,
      bidang: String(body?.bidang || "PSDM").trim(),
      category: String(body?.category || "Program Kerja").trim(),
      status: (body?.status || "Akan Datang") as ProgramStatus,
      date: String(body?.date || "Periode 2026–2027").trim(),
      location: String(body?.location || "Kampus USB YPKP Bandung").trim(),
      quota: String(body?.quota || "Mahasiswa Sistem Informasi").trim(),
      image: String(body?.image || "/images/event-workshop.svg").trim(),
      summary,
      description: String(body?.description || summary).trim(),
      highlights: highlights.length > 0 ? highlights : [summary],
      registrationOpen: Boolean(body?.registrationOpen),
    };

    const db = await readDb();
    db.programs.unshift(program);
    await writeDb(db);
    return NextResponse.json({ ok: true, program }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Gagal menyimpan program kerja." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "superadmin") {
    return NextResponse.json(
      { error: "Hanya Superadmin yang dapat mengedit program kerja." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const id = String(body?.id || "").trim();
    const db = await readDb();
    const idx = db.programs.findIndex((p) => p.id === id);
    if (idx === -1) {
      return NextResponse.json({ error: "Program kerja tidak ditemukan." }, { status: 404 });
    }

    const current = db.programs[idx];
    const highlights =
      typeof body.highlights === "string"
        ? body.highlights
            .split("\n")
            .map((l: string) => l.trim())
            .filter(Boolean)
        : current.highlights;

    db.programs[idx] = {
      ...current,
      title: body.title ? String(body.title).trim() : current.title,
      bidang: body.bidang ? String(body.bidang).trim() : current.bidang,
      category: body.category ? String(body.category).trim() : current.category,
      status: (body.status || current.status) as ProgramStatus,
      date: body.date ? String(body.date).trim() : current.date,
      location: body.location ? String(body.location).trim() : current.location,
      quota: body.quota ? String(body.quota).trim() : current.quota,
      image: body.image ? String(body.image).trim() : current.image,
      summary: body.summary ? String(body.summary).trim() : current.summary,
      description: body.description ? String(body.description).trim() : current.description,
      highlights: highlights.length > 0 ? highlights : current.highlights,
      registrationOpen:
        typeof body.registrationOpen === "boolean"
          ? body.registrationOpen
          : current.registrationOpen,
    };

    await writeDb(db);
    return NextResponse.json({ ok: true, program: db.programs[idx] });
  } catch {
    return NextResponse.json({ error: "Gagal memperbarui program kerja." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "superadmin") {
    return NextResponse.json(
      { error: "Hanya Superadmin yang dapat menghapus program kerja." },
      { status: 403 }
    );
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "ID proker wajib disertakan." }, { status: 400 });
  }

  const db = await readDb();
  db.programs = db.programs.filter((p) => p.id !== id);
  await writeDb(db);
  return NextResponse.json({ ok: true });
}
