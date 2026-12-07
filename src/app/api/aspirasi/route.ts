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

const VALID_ASPIRATION_CATEGORIES: readonly AspirationCategory[] = [
  "Akademik",
  "Fasilitas Kampus",
  "Internal HMSI",
  "Kemahasiswaan & Sosial",
  "Lainnya",
];

function cleanInput(val: unknown): string {
  if (typeof val !== "string") return "";
  return val.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim();
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Format permintaan tidak valid." },
        { status: 400 }
      );
    }

    const { category, title, message, anonymous, name, batch, publishPublic } =
      body as Record<string, unknown>;

    const cleanCategory = cleanInput(category);
    const cleanTitle = cleanInput(title);
    const cleanMessage = cleanInput(message);
    const cleanName = cleanInput(name);
    const cleanBatch = cleanInput(batch);

    if (!cleanCategory || !cleanTitle || !cleanMessage) {
      return NextResponse.json(
        { error: "Kategori, judul, dan isi aspirasi wajib diisi." },
        { status: 400 }
      );
    }

    if (!VALID_ASPIRATION_CATEGORIES.includes(cleanCategory as AspirationCategory)) {
      return NextResponse.json(
        { error: "Kategori aspirasi tidak valid." },
        { status: 400 }
      );
    }

    if (cleanTitle.length < 5 || cleanTitle.length > 140) {
      return NextResponse.json(
        { error: "Judul aspirasi harus terdiri dari 5 hingga 140 karakter." },
        { status: 400 }
      );
    }

    if (cleanMessage.length < 10 || cleanMessage.length > 2000) {
      return NextResponse.json(
        { error: "Isi aspirasi harus terdiri dari 10 hingga 2000 karakter." },
        { status: 400 }
      );
    }

    if (cleanName.length > 80 || cleanBatch.length > 20) {
      return NextResponse.json(
        { error: "Nama atau angkatan melebihi batas karakter yang diizinkan." },
        { status: 400 }
      );
    }

    const randomNum = Math.floor(100 + Math.random() * 900);
    const ticketCode = `ASP-2026-${randomNum}`;

    const record: PublicAspiration = {
      id: `asp-${Date.now()}`,
      ticketCode,
      category: cleanCategory as AspirationCategory,
      title: cleanTitle,
      summary: cleanMessage,
      date: new Intl.DateTimeFormat("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "Asia/Jakarta",
      }).format(new Date()),
      status: "Diterima",
      response:
        "Aspirasi telah masuk ke sistem HMSI USB YPKP Bandung dan sedang menunggu peninjauan pengurus.",
      anonymous: Boolean(anonymous),
      senderLabel: anonymous
        ? "Mahasiswa SI (Anonim)"
        : `${cleanName || "Mahasiswa SI"}${cleanBatch ? ` (${cleanBatch})` : ""}`,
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
