import { NextResponse } from "next/server";
import { canManageAttendance, getCurrentUser } from "@/lib/auth";
import { readDb, writeDb, type BidangCode } from "@/lib/db";
import type { AgendaEvent } from "@/data/extras";

export async function GET() {
  const db = await readDb();
  if (db.siteVisibility?.hideProker) {
    const user = await getCurrentUser();
    if (!user || user.role === "calon_pengurus") {
      return NextResponse.json({ agendas: [], hidden: true });
    }
  }
  return NextResponse.json({ agendas: db.agendas });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || !canManageAttendance(user.role)) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  try {
    const body = await request.json();
    const title = String(body?.title || "").trim();
    const date = String(body?.date || "").trim();
    const startTime = String(body?.startTime || "09:00").trim();
    const endTime = String(body?.endTime || "12:00").trim();
    const location = String(body?.location || "USB YPKP Bandung").trim();
    const bidang = (body?.bidang || "SEMUA") as BidangCode | "SEMUA";
    const type = (body?.type || "Agenda") as AgendaEvent["type"];
    const description = String(body?.description || "").trim();

    if (!title || !date) {
      return NextResponse.json(
        { error: "Judul kegiatan dan tanggal wajib diisi." },
        { status: 400 }
      );
    }

    const item: AgendaEvent = {
      id: `ag-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      title,
      date,
      startTime,
      endTime,
      location,
      bidang,
      type,
      description: description || "Agenda resmi HMSI Universitas Sangga Buana YPKP Bandung.",
      createdBy: user.nama,
    };

    const db = await readDb();
    db.agendas.push(item);
    db.agendas.sort((a, b) => a.date.localeCompare(b.date));
    await writeDb(db);
    return NextResponse.json({ ok: true, agenda: item }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Gagal menambah agenda." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const user = await getCurrentUser();
  if (!user || !canManageAttendance(user.role)) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "ID wajib disertakan." }, { status: 400 });
  }
  const db = await readDb();
  db.agendas = db.agendas.filter((a) => a.id !== id);
  await writeDb(db);
  return NextResponse.json({ ok: true });
}
