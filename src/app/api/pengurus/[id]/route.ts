import { NextResponse } from "next/server";
import { canManagePengurus, getCurrentUser } from "@/lib/auth";
import {
  hashPassword,
  readDb,
  sanitizePengurus,
  writeDb,
  type BidangCode,
  type UserRole,
} from "@/lib/db";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!canManagePengurus(user.role)) {
    return NextResponse.json({ error: "Akses ditolak. Khusus Superadmin." }, { status: 403 });
  }

  const { id } = await params;
  const db = await readDb();
  const idx = db.pengurus.findIndex((p) => p.id === id);
  if (idx === -1) {
    return NextResponse.json({ error: "Data pengurus tidak ditemukan." }, { status: 404 });
  }

  try {
    const body = await request.json();
    const target = db.pengurus[idx];

    if (body.npm) target.npm = String(body.npm).trim();
    if (body.npp) target.npp = String(body.npp).trim();
    if (body.nama) target.nama = String(body.nama).trim();
    if (body.email) target.email = String(body.email).trim().toLowerCase();
    if (body.role && ["superadmin", "admin", "user", "calon_pengurus"].includes(body.role)) {
      target.role = body.role as UserRole;
    }
    if (body.jabatan) target.jabatan = String(body.jabatan).trim();
    if (
      body.bidang &&
      ["BPH", "PSDM", "BKS", "HUMAS", "BEKRAF", "MEDINKOM", "CALON"].includes(body.bidang)
    ) {
      target.bidang = body.bidang as BidangCode;
    }
    if (body.subBidang !== undefined) target.subBidang = String(body.subBidang).trim();
    if (body.angkatan) target.angkatan = String(body.angkatan).trim();
    if (body.noHp !== undefined) target.noHp = String(body.noHp).trim();
    if (body.statusAktif && ["Aktif", "Nonaktif"].includes(body.statusAktif)) {
      target.statusAktif = body.statusAktif;
    }
    let resetPasswordValue: string | undefined;
    if (body.resetPassword === true) {
      const defaultPass =
        target.role === "superadmin"
          ? "superadmin123"
          : target.role === "admin"
          ? "admin123"
          : "hmsi2026";
      target.passwordHash = hashPassword(defaultPass);
      resetPasswordValue = defaultPass;
    } else if (body.newPassword && String(body.newPassword).trim().length >= 6) {
      target.passwordHash = hashPassword(String(body.newPassword).trim());
    }

    db.pengurus[idx] = target;
    await writeDb(db);

    return NextResponse.json({
      ok: true,
      pengurus: sanitizePengurus(target),
      ...(resetPasswordValue ? { temporaryPassword: resetPasswordValue } : {}),
    });
  } catch {
    return NextResponse.json({ error: "Gagal memperbarui data pengurus." }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!canManagePengurus(user.role)) {
    return NextResponse.json({ error: "Akses ditolak. Khusus Superadmin." }, { status: 403 });
  }

  const { id } = await params;
  if (id === user.id) {
    return NextResponse.json(
      { error: "Tidak dapat menghapus akun yang sedang digunakan." },
      { status: 400 }
    );
  }

  const db = await readDb();
  const nextList = db.pengurus.filter((p) => p.id !== id);
  if (nextList.length === db.pengurus.length) {
    return NextResponse.json({ error: "Data pengurus tidak ditemukan." }, { status: 404 });
  }

  db.pengurus = nextList;
  await writeDb(db);
  return NextResponse.json({ ok: true });
}
