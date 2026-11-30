import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { readDb, writeDb } from "@/lib/db";
import type {
  AspirationCategory,
  AspirationStatus,
  PublicAspiration,
} from "@/data/aspirations";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const wantAll = searchParams.get("all") === "1";
  const ticketQuery = String(searchParams.get("ticket") || "").trim().toUpperCase();
  const db = await readDb();

  if (ticketQuery) {
    const matched = db.aspirations.find(
      (a) => a.ticketCode.toUpperCase() === ticketQuery
    );
    if (!matched) {
      return NextResponse.json(
        { error: `Kode tiket "${ticketQuery}" tidak ditemukan.` },
        { status: 404 }
      );
    }
    return NextResponse.json({ ok: true, aspiration: matched });
  }

  if (wantAll) {
    const user = await getCurrentUser();
    if (user?.role === "superadmin") {
      return NextResponse.json({ aspirations: db.aspirations });
    }
  }

  return NextResponse.json({
    aspirations: db.aspirations.filter((a) => a.isVisible),
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { category, title, message, anonymous, name, batch, publishPublic } =
      body ?? {};

    if (!category || !title || !message) {
      return NextResponse.json(
        { error: "Kategori, judul, dan isi aspirasi wajib diisi." },
        { status: 400 }
      );
    }

    const randomNum = Math.floor(100 + Math.random() * 900);
    const ticketCode = `ASP-2026-${randomNum}`;

    const record: PublicAspiration = {
      id: `asp-${Date.now()}`,
      ticketCode,
      category: String(category) as AspirationCategory,
      title: String(title).trim(),
      summary: String(message).trim(),
      date: new Intl.DateTimeFormat("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(new Date()),
      status: "Diterima",
      response:
        "Aspirasi telah masuk ke sistem HMSI USB YPKP Bandung dan sedang menunggu peninjauan pengurus.",
      anonymous: Boolean(anonymous),
      senderLabel: anonymous
        ? "Mahasiswa SI (Anonim)"
        : `${String(name || "Mahasiswa SI").trim()}${
            batch ? ` (${String(batch).trim()})` : ""
          }`,
      isVisible: Boolean(publishPublic),
    };

    const db = await readDb();
    db.aspirations.unshift(record);
    await writeDb(db);

    return NextResponse.json({ ok: true, data: record }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Terjadi kesalahan saat memproses aspirasi." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "superadmin") {
    return NextResponse.json(
      { error: "Hanya Superadmin yang dapat memoderasi aspirasi." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const id = String(body?.id || "").trim();
    const db = await readDb();
    const idx = db.aspirations.findIndex((a) => a.id === id);
    if (idx === -1) {
      return NextResponse.json(
        { error: "Aspirasi tidak ditemukan." },
        { status: 404 }
      );
    }

    const current = db.aspirations[idx];
    db.aspirations[idx] = {
      ...current,
      isVisible:
        typeof body.isVisible === "boolean" ? body.isVisible : current.isVisible,
      status:
        body.status && ["Diterima", "Diproses", "Selesai"].includes(body.status)
          ? (body.status as AspirationStatus)
          : current.status,
      response:
        typeof body.response === "string" ? body.response.trim() : current.response,
    };

    await writeDb(db);
    return NextResponse.json({ ok: true, aspiration: db.aspirations[idx] });
  } catch {
    return NextResponse.json(
      { error: "Gagal memperbarui status aspirasi." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "superadmin") {
    return NextResponse.json(
      { error: "Hanya Superadmin yang dapat menghapus aspirasi." },
      { status: 403 }
    );
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "ID aspirasi wajib disertakan." }, { status: 400 });
  }

  const db = await readDb();
  db.aspirations = db.aspirations.filter((a) => a.id !== id);
  await writeDb(db);
  return NextResponse.json({ ok: true });
}
