import { NextResponse } from "next/server";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function cleanText(val: unknown): string {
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

    return NextResponse.json(
      {
        ok: true,
        referenceId: `MSG-${Math.floor(1000 + Math.random() * 9000)}`,
        received: {
          type: type === "partnership" ? "Media Partner / Sponsorship" : "Pesan Umum",
          name: cleanName,
          email: cleanEmail,
          organization: cleanOrg || "-",
          subject: cleanSubject || "Pesan dari Website HMSI",
        },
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
