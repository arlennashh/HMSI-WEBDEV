import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  hashPassword,
  readDb,
  sanitizePengurus,
  verifyPassword,
  writeDb,
} from "@/lib/db";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json({ user });
}

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Silakan login terlebih dahulu." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const db = await readDb();
    const idx = db.pengurus.findIndex((p) => p.id === user.id);
    if (idx === -1) {
      return NextResponse.json({ error: "Akun tidak ditemukan." }, { status: 404 });
    }

    const target = db.pengurus[idx];

    if (typeof body.nama === "string" && body.nama.trim()) {
      target.nama = body.nama.trim();
    }
    if (typeof body.email === "string") {
      const nextEmail = body.email.trim().toLowerCase();
      if (nextEmail) {
        const dup = db.pengurus.find(
          (p) => p.id !== target.id && p.email.trim().toLowerCase() === nextEmail
        );
        if (dup) {
          return NextResponse.json(
            { error: "Email tersebut sudah digunakan pengurus lain." },
            { status: 409 }
          );
        }
      }
      target.email = nextEmail;
    }
    if (typeof body.noHp === "string") target.noHp = body.noHp.trim() || "-";
    if (typeof body.angkatan === "string" && body.angkatan.trim()) {
      target.angkatan = body.angkatan.trim();
    }
    if (typeof body.avatarUrl === "string") target.avatarUrl = body.avatarUrl.trim();
    if (typeof body.bio === "string") target.bio = body.bio.trim();
    if (typeof body.instagram === "string") target.instagram = body.instagram.trim();
    if (typeof body.linkedin === "string") target.linkedin = body.linkedin.trim();
    if (typeof body.skills === "string") target.skills = body.skills.trim();

    // Optional password change with current password verification
    if (body.newPassword) {
      const currentPass = String(body.currentPassword || "");
      const nextPass = String(body.newPassword || "").trim();
      if (nextPass.length < 6) {
        return NextResponse.json(
          { error: "Kata sandi baru minimal 6 karakter." },
          { status: 400 }
        );
      }
      if (!verifyPassword(currentPass, target.passwordHash)) {
        return NextResponse.json(
          { error: "Kata sandi saat ini tidak sesuai." },
          { status: 400 }
        );
      }
      target.passwordHash = hashPassword(nextPass);
    }

    db.pengurus[idx] = target;
    await writeDb(db);

    return NextResponse.json({ ok: true, user: sanitizePengurus(target) });
  } catch {
    return NextResponse.json(
      { error: "Gagal memperbarui profil pribadi." },
      { status: 500 }
    );
  }
}
