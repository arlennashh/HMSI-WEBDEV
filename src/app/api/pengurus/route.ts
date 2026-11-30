import crypto from "crypto";
import { NextResponse } from "next/server";
import { canManagePengurus, getCurrentUser, isPengurusMember } from "@/lib/auth";
import {
  hashPassword,
  readDb,
  sanitizePengurus,
  writeDb,
  type BidangCode,
  type PengurusRecord,
  type UserRole,
} from "@/lib/db";

const VALID_ROLES: UserRole[] = ["superadmin", "admin", "user", "calon_pengurus"];
const VALID_BIDANG: BidangCode[] = [
  "BPH",
  "PSDM",
  "BKS",
  "HUMAS",
  "BEKRAF",
  "MEDINKOM",
  "CALON",
];

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Silakan login terlebih dahulu." }, { status: 401 });
  }
  if (!isPengurusMember(user.role)) {
    return NextResponse.json(
      { error: "Akses database pengurus khusus untuk pengurus aktif HMSI." },
      { status: 403 }
    );
  }

  const db = await readDb();
  return NextResponse.json({
    pengurus: db.pengurus.map(sanitizePengurus),
  });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!canManagePengurus(user.role)) {
    return NextResponse.json(
      { error: "Hanya Superadmin (Ketua, Wakil, Sekretaris, Pengelola Web) yang dapat menambah pengurus." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const npm = String(body?.npm || "-").trim();
    const npp = String(body?.npp || "-").trim();
    const nama = String(body?.nama || "").trim();
    const email = String(body?.email || "").trim().toLowerCase();
    const password = String(body?.password || "hmsi2026");
    const role = (body?.role || "user") as UserRole;
    const jabatan = String(
      body?.jabatan || (role === "calon_pengurus" ? "Calon Pengurus HMSI" : "Pengurus")
    ).trim();
    const bidang = (
      body?.bidang || (role === "calon_pengurus" ? "CALON" : "PSDM")
    ) as BidangCode;
    const subBidang = String(
      body?.subBidang || (role === "calon_pengurus" ? "Kaderisasi / Maba" : "-")
    ).trim();
    const angkatan = String(
      body?.angkatan || (role === "calon_pengurus" ? "2026" : "2025")
    ).trim();
    const noHp = String(body?.noHp || "-").trim();

    if (!nama || (npm === "-" && npp === "-")) {
      return NextResponse.json(
        { error: "Nama Lengkap serta minimal NPM atau NPP wajib diisi." },
        { status: 400 }
      );
    }
    if (!VALID_ROLES.includes(role) || !VALID_BIDANG.includes(bidang)) {
      return NextResponse.json({ error: "Role atau Bidang tidak valid." }, { status: 400 });
    }

    const db = await readDb();
    const duplicate = db.pengurus.find(
      (p) =>
        (email !== "" && p.email.trim().toLowerCase() === email) ||
        (npm !== "-" && p.npm.toLowerCase() === npm.toLowerCase()) ||
        (npp !== "-" && p.npp.toLowerCase() === npp.toLowerCase())
    );
    if (duplicate) {
      return NextResponse.json(
        { error: "NPM, NPP, atau Email sudah terdaftar dalam database pengurus." },
        { status: 409 }
      );
    }

    const created: PengurusRecord = {
      id: `usr-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      npm,
      npp,
      nama,
      email,
      passwordHash: hashPassword(password),
      qrSecret: crypto.randomBytes(16).toString("hex"),
      role,
      jabatan,
      bidang,
      subBidang,
      angkatan,
      noHp,
      avatarUrl: "",
      bio: "",
      instagram: "",
      linkedin: "",
      skills: "",
      statusAktif: "Aktif",
      createdAt: new Date().toISOString(),
    };

    db.pengurus.push(created);
    await writeDb(db);

    return NextResponse.json(
      { ok: true, pengurus: sanitizePengurus(created) },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Gagal menambahkan data pengurus." },
      { status: 500 }
    );
  }
}
