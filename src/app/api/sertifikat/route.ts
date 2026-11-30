import { NextResponse } from "next/server";
import { canManageAttendance, getCurrentUser } from "@/lib/auth";
import { readDb, writeDb } from "@/lib/db";
import type { CertRole, CertificateRecord } from "@/data/extras";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = String(searchParams.get("code") || "").trim().toUpperCase();
  const wantAll = searchParams.get("all") === "1";
  const db = await readDb();

  if (code) {
    const found = db.certificates.find(
      (c) => c.certNumber.toUpperCase() === code
    );
    if (!found) {
      return NextResponse.json(
        { error: `Nomor sertifikat "${code}" tidak terdaftar di database resmi HMSI.` },
        { status: 404 }
      );
    }
    return NextResponse.json({ ok: true, certificate: found });
  }

  if (wantAll) {
    const user = await getCurrentUser();
    if (user && canManageAttendance(user.role)) {
      return NextResponse.json({ certificates: db.certificates });
    }
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  return NextResponse.json({ totalIssued: db.certificates.length });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || !canManageAttendance(user.role)) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  try {
    const body = await request.json();
    const certNumber = String(body?.certNumber || "").trim().toUpperCase();
    const recipientName = String(body?.recipientName || "").trim();
    const npm = String(body?.npm || "-").trim();
    const eventName = String(body?.eventName || "").trim();
    const role = String(body?.role || "Peserta") as CertRole;
    const issuedDate = String(
      body?.issuedDate ||
        new Intl.DateTimeFormat("id-ID", {
          day: "numeric",
          month: "long",
          year: "numeric",
        }).format(new Date())
    ).trim();
    const bidang = String(body?.bidang || "HMSI").trim();

    if (!certNumber || !recipientName || !eventName) {
      return NextResponse.json(
        { error: "Nomor sertifikat, nama penerima, dan nama kegiatan wajib diisi." },
        { status: 400 }
      );
    }

    const db = await readDb();
    const dup = db.certificates.find(
      (c) => c.certNumber.toUpperCase() === certNumber
    );
    if (dup) {
      return NextResponse.json(
        { error: `Nomor sertifikat ${certNumber} sudah terdaftar.` },
        { status: 409 }
      );
    }

    const record: CertificateRecord = {
      id: `cert-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      certNumber,
      recipientName,
      npm: npm || "-",
      eventName,
      role,
      issuedDate,
      bidang,
      status: "Valid",
    };

    db.certificates.unshift(record);
    await writeDb(db);
    return NextResponse.json({ ok: true, certificate: record }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Gagal menerbitkan sertifikat." },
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
  db.certificates = db.certificates.filter((c) => c.id !== id);
  await writeDb(db);
  return NextResponse.json({ ok: true });
}
