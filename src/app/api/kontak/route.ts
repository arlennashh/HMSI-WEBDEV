import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { type, name, email, organization, subject, message } = body ?? {};

    if (!name || !email || !message) {
      return NextResponse.json(
        { error: "Nama, email, dan isi pesan wajib dilengkapi." },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        referenceId: `MSG-${Math.floor(1000 + Math.random() * 9000)}`,
        received: {
          type: type === "partnership" ? "Media Partner / Sponsorship" : "Pesan Umum",
          name,
          email,
          organization: organization || "-",
          subject: subject || "Pesan dari Website HMSI",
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
