import { promises as fs } from "fs";
import path from "path";
import crypto from "crypto";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";

const ALLOWED_EXT: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
};

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_INLINE_FALLBACK_BYTES = 1.2 * 1024 * 1024; // 1.2 MB untuk fallback serverless read-only

async function uploadToCloudinary(
  bytes: Buffer,
  mimeType: string,
  folder: string
): Promise<string | null> {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) return null;

  const timestamp = Math.floor(Date.now() / 1000).toString();
  const targetFolder = `hmsi-usb-ypkp/${folder}`;
  const sigBase = `folder=${targetFolder}&timestamp=${timestamp}${apiSecret}`;
  const signature = crypto.createHash("sha1").update(sigBase).digest("hex");

  const payload = new FormData();
  payload.append("file", `data:${mimeType};base64,${bytes.toString("base64")}`);
  payload.append("api_key", apiKey);
  payload.append("timestamp", timestamp);
  payload.append("folder", targetFolder);
  payload.append("signature", signature);

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`,
    { method: "POST", body: payload }
  );
  if (!res.ok) {
    throw new Error("Upload ke Cloudinary gagal.");
  }
  const json = (await res.json()) as { secure_url?: string };
  return json.secure_url || null;
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Silakan login terlebih dahulu." }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const folder = String(formData.get("folder") || "general")
      .replace(/[^a-z0-9_-]/gi, "")
      .toLowerCase();

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "File gambar tidak ditemukan." }, { status: 400 });
    }

    const ext = ALLOWED_EXT[file.type];
    if (!ext) {
      return NextResponse.json(
        { error: "Format gambar harus JPG, PNG, WEBP, atau GIF." },
        { status: 400 }
      );
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "Ukuran gambar maksimal 5 MB." },
        { status: 400 }
      );
    }

    const bytes = Buffer.from(await file.arrayBuffer());
    const safeFolder = ["avatars", "berita", "proker", "galeri"].includes(folder)
      ? folder
      : "general";
    if (user.role === "calon_pengurus" && safeFolder !== "avatars") {
      return NextResponse.json(
        { error: "Calon Pengurus hanya dapat mengunggah foto profil." },
        { status: 403 }
      );
    }
    // Tier 1: Cloudinary CDN (jika env CLOUDINARY_* dikonfigurasi pada hosting gratis)
    const cloudUrl = await uploadToCloudinary(bytes, file.type, safeFolder);
    if (cloudUrl) {
      return NextResponse.json(
        { ok: true, url: cloudUrl, storage: "cloudinary" },
        { status: 201 }
      );
    }

    // Tier 2: Penyimpanan lokal public/uploads (localhost / VPS / Docker)
    const filename = `${safeFolder}-${Date.now()}-${crypto
      .randomBytes(4)
      .toString("hex")}${ext}`;

    try {
      const uploadDir = path.join(process.cwd(), "public", "uploads");
      await fs.mkdir(uploadDir, { recursive: true });
      await fs.writeFile(path.join(uploadDir, filename), bytes);
      return NextResponse.json(
        { ok: true, url: `/uploads/${filename}`, storage: "local" },
        { status: 201 }
      );
    } catch {
      // Tier 3: Fallback otomatis untuk hosting serverless read-only (mis. Vercel tanpa Cloudinary)
      if (bytes.length > MAX_INLINE_FALLBACK_BYTES) {
        return NextResponse.json(
          {
            error:
              "Ukuran gambar terlalu besar untuk mode serverless tanpa Cloudinary (maksimal 1.2 MB). Kompres gambar atau tambahkan env CLOUDINARY_*.",
          },
          { status: 413 }
        );
      }
      const dataUrl = `data:${file.type};base64,${bytes.toString("base64")}`;
      return NextResponse.json(
        { ok: true, url: dataUrl, storage: "inline" },
        { status: 201 }
      );
    }
  } catch {
    return NextResponse.json(
      { error: "Gagal mengunggah gambar." },
      { status: 500 }
    );
  }
}
