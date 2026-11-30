import { NextResponse } from "next/server";
import { canManageAttendance, getCurrentUser } from "@/lib/auth";
import { readDb, writeDb } from "@/lib/db";
import type { ProgramRegistration } from "@/data/extras";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user || !canManageAttendance(user.role)) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }
  const { searchParams } = new URL(request.url);
  const programId = searchParams.get("programId");
  const db = await readDb();
  const list = programId
    ? db.programRegistrations.filter((r) => r.programId === programId)
    : db.programRegistrations;

  return NextResponse.json({ registrations: list });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const programId = String(body?.programId || "").trim();
    const name = String(body?.name || "").trim();
    const npm = String(body?.npm || "-").trim();
    const email = String(body?.email || "").trim().toLowerCase();
    const phone = String(body?.phone || "-").trim();
    const note = String(body?.note || "").trim();

    if (!programId || !name || !email) {
      return NextResponse.json(
        { error: "Nama lengkap dan email aktif wajib diisi." },
        { status: 400 }
      );
    }

    const db = await readDb();
    const prog = db.programs.find((p) => p.id === programId);
    if (!prog) {
      return NextResponse.json(
        { error: "Program kerja tidak ditemukan." },
        { status: 404 }
      );
    }
    if (!prog.registrationOpen) {
      return NextResponse.json(
        { error: "Pendaftaran untuk program kerja ini sudah ditutup." },
        { status: 400 }
      );
    }

    const dup = db.programRegistrations.find(
      (r) => r.programId === programId && r.email.toLowerCase() === email
    );
    if (dup) {
      return NextResponse.json(
        { error: "Email tersebut sudah terdaftar pada program kerja ini." },
        { status: 409 }
      );
    }

    const record: ProgramRegistration = {
      id: `reg-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      programId: prog.id,
      programTitle: prog.title,
      bidang: prog.bidang,
      name,
      npm: npm || "-",
      email,
      phone: phone || "-",
      note,
      createdAt: new Date().toISOString(),
    };

    db.programRegistrations.unshift(record);
    await writeDb(db);

    return NextResponse.json({ ok: true, registration: record }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Gagal memproses pendaftaran." },
      { status: 500 }
    );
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
  db.programRegistrations = db.programRegistrations.filter((r) => r.id !== id);
  await writeDb(db);
  return NextResponse.json({ ok: true });
}
