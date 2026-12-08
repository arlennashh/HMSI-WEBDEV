import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { readDb, writeDb, type ContactMessageRecord } from "@/lib/db";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function cleanText(val: unknown): string {
  if (typeof val !== "string") return "";
  return val.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim();
}

export async function GET() {
  const user = await getCurrentUser();
  if (
    !user ||
    (user.role !== "superadmin" &&
      user.role !== "admin" &&
      user.bidang !== "HUMAS" &&
      user.bidang !== "BPH")
  ) {
    return NextResponse.json(
      { error: "Akses inbox kontak dibatasi untuk BPH, HUMAS, & Admin." },
      { status: 403 }
    );
  }

  const db = await readDb();
  return NextResponse.json({
    ok: true,
    messages: db.contactMessages ?? [],
  });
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

    const { type, name, email, organization, subject, message } =
      body as Record<string, unknown>;

    const cleanName = cleanText(name);
    const cleanEmail = cleanText(email).toLowerCase();
    const cleanOrg = cleanText(organization);
    const cleanSubject = cleanText(subject);
    const cleanMessage = cleanText(message);

    if (!cleanName || !cleanEmail || !cleanMessage) {
      return NextResponse.json(
        { error: "Nama, email, dan isi pesan wajib dilengkapi." },
        { status: 400 }
      );
    }

    if (cleanName.length < 2 || cleanName.length > 100) {
      return NextResponse.json(
        { error: "Nama harus terdiri dari 2 hingga 100 karakter." },
        { status: 400 }
      );
    }

    if (cleanEmail.length > 120 || !EMAIL_RE.test(cleanEmail)) {
      return NextResponse.json(
        { error: "Format alamat email tidak valid." },
        { status: 400 }
      );
    }

    if (cleanOrg.length > 120 || cleanSubject.length > 150) {
      return NextResponse.json(
        { error: "Nama instansi atau subjek pesan terlalu panjang." },
        { status: 400 }
      );
    }

    if (cleanMessage.length < 10 || cleanMessage.length > 2000) {
      return NextResponse.json(
        { error: "Isi pesan harus terdiri dari 10 hingga 2000 karakter." },
        { status: 400 }
      );
    }

    const referenceId = `MSG-${Math.floor(1000 + Math.random() * 9000)}`;
    const resolvedType: ContactMessageRecord["type"] =
      type === "partnership" ? "Media Partner / Sponsorship" : "Pesan Umum";
    const resolvedOrg = cleanOrg || "-";
    const resolvedSubject = cleanSubject || "Pesan dari Website HMSI";
    const nowIso = new Date().toISOString();

    const record: ContactMessageRecord = {
      id: `contact-${Date.now()}`,
      referenceId,
      type: resolvedType,
      name: cleanName,
      email: cleanEmail,
      organization: resolvedOrg,
      subject: resolvedSubject,
      message: cleanMessage,
      createdAt: nowIso,
    };

    const db = await readDb();
    const existing = Array.isArray(db.contactMessages) ? db.contactMessages : [];
    db.contactMessages = [record, ...existing].slice(0, 200);

    // Notify BPH & HUMAS in-app so no external inquiry goes unnoticed
    const existingNotifs = Array.isArray(db.notifications) ? db.notifications : [];
    db.notifications = [
      {
        id: `notif-contact-${Date.now()}`,
        title: `Pesan Baru (${referenceId}): ${resolvedSubject}`,
        body: `Dari ${cleanName}${resolvedOrg !== "-" ? ` (${resolvedOrg})` : ""} — ${cleanEmail}`,
        category: "Sistem" as const,
        url: "/portal",
        createdBy: "Sistem Kontak Website",
        createdAt: nowIso,
        targetType: "bidang" as const,
        targetBidang: ["HUMAS", "BPH"],
        targetLabel: "Bidang HUMAS & BPH",
      },
      ...existingNotifs,
    ].slice(0, 80);

    await writeDb(db);

    return NextResponse.json(
      {
        ok: true,
        referenceId,
        received: record,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Gagal mengirim pesan. Silakan coba kembali." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const user = await getCurrentUser();
  if (
    !user ||
    (user.role !== "superadmin" &&
      user.role !== "admin" &&
      user.bidang !== "HUMAS")
  ) {
    return NextResponse.json(
      { error: "Tidak memiliki akses untuk menghapus pesan kontak." },
      { status: 403 }
    );
  }

  const { searchParams } = new URL(request.url);
  const id = String(searchParams.get("id") || "").trim();
  if (!id) {
    return NextResponse.json({ error: "ID pesan wajib diisi." }, { status: 400 });
  }

  const db = await readDb();
  db.contactMessages = (db.contactMessages ?? []).filter((m) => m.id !== id);
  await writeDb(db);
  return NextResponse.json({ ok: true });
}
