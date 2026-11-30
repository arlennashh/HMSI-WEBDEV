import { NextResponse } from "next/server";
import { canManageAttendance, getCurrentUser, isPengurusMember } from "@/lib/auth";
import { readDb, writeDb } from "@/lib/db";
import type { ArchiveDocument, DocumentCategory } from "@/data/extras";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isPengurusMember(user.role)) {
    return NextResponse.json({ error: "Akses khusus pengurus aktif." }, { status: 403 });
  }
  const db = await readDb();
  return NextResponse.json({ documents: db.documents });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || !canManageAttendance(user.role)) {
    return NextResponse.json(
      { error: "Hanya Admin / Sekretaris / Superadmin yang dapat menambah dokumen." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const title = String(body?.title || "").trim();
    const category = String(body?.category || "Notulensi Rapat") as DocumentCategory;
    const date = String(body?.date || new Date().toISOString().slice(0, 10)).trim();
    const url = String(body?.url || "").trim();
    const summary = String(body?.summary || "").trim();

    if (!title || !url) {
      return NextResponse.json(
        { error: "Judul dokumen dan tautan (Google Drive / URL file) wajib diisi." },
        { status: 400 }
      );
    }

    const doc: ArchiveDocument = {
      id: `doc-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      title,
      category,
      date,
      url,
      summary: summary || "Dokumen arsip resmi pengurus HMSI USB YPKP Bandung.",
      uploadedBy: user.nama,
      createdAt: new Date().toISOString(),
    };

    const db = await readDb();
    db.documents.unshift(doc);
    await writeDb(db);
    return NextResponse.json({ ok: true, document: doc }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Gagal menyimpan dokumen." }, { status: 500 });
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
  db.documents = db.documents.filter((d) => d.id !== id);
  await writeDb(db);
  return NextResponse.json({ ok: true });
}
