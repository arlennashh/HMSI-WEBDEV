import { promises as fs } from "fs";
import path from "path";
import crypto from "crypto";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { readDb, writeDb, type MediaLibraryItem } from "@/lib/db";

const ALLOWED_IMAGE_EXT: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
};

const ALLOWED_VIDEO_EXT: Record<string, string> = {
  "video/mp4": ".mp4",
  "video/webm": ".webm",
  "video/quicktime": ".mov",
};

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_VIDEO_BYTES = 25 * 1024 * 1024; // 25 MB
const MAX_INLINE_FALLBACK_BYTES = 1.2 * 1024 * 1024; // 1.2 MB untuk fallback serverless read-only

async function recordToLibrary(item: MediaLibraryItem): Promise<void> {
  try {
    const db = await readDb();
    const list = Array.isArray(db.mediaLibrary) ? db.mediaLibrary : [];
    db.mediaLibrary = [item, ...list.filter((m) => m.url !== item.url)].slice(
      0,
      120
    );
    await writeDb(db);
  } catch {
    // non-fatal
  }
}

async function uploadToCloudinary(
  bytes: Buffer,
  mimeType: string,
  folder: string,
  resourceType: "image" | "video"
): Promise<{ url: string; publicId?: string } | null> {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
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
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/${resourceType}/upload`,
    { method: "POST", body: payload }
  );
  const json = (await res.json().catch(() => ({}))) as {
    secure_url?: string;
    public_id?: string;
    error?: { message?: string };
  };
  if (!res.ok || !json.secure_url) {
    throw new Error(
      json?.error?.message
        ? `Cloudinary: ${json.error.message}`
        : `Upload ke Cloudinary gagal (HTTP ${res.status}).`
    );
  }
  return { url: json.secure_url, publicId: json.public_id };
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Silakan login terlebih dahulu." },
      { status: 401 }
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const folder = String(formData.get("folder") || "general")
      .replace(/[^a-z0-9_-]/gi, "")
      .toLowerCase();

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "File media tidak ditemukan." },
        { status: 400 }
      );
    }

    const isVideo = Boolean(ALLOWED_VIDEO_EXT[file.type]);
    const ext = ALLOWED_IMAGE_EXT[file.type] || ALLOWED_VIDEO_EXT[file.type];
    if (!ext) {
      return NextResponse.json(
        {
          error: `Format "${file.type || "tidak dikenal"}" tidak didukung. Gunakan gambar (JPG, PNG, WEBP, GIF) atau video (MP4, WEBM, MOV).`,
        },
        { status: 400 }
      );
    }

    const safeFolder = ["avatars", "berita", "proker", "galeri", "hero"].includes(
      folder
    )
      ? folder
      : "general";

    if (user.role === "calon_pengurus" && safeFolder !== "avatars") {
      return NextResponse.json(
        { error: "Calon Pengurus hanya dapat mengunggah foto profil." },
        { status: 403 }
      );
    }

    if (isVideo && user.role !== "superadmin" && user.role !== "admin") {
      return NextResponse.json(
        { error: "Hanya Admin/Superadmin yang dapat mengunggah file video." },
        { status: 403 }
      );
    }

    const maxAllowed = isVideo ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES;
    if (file.size > maxAllowed) {
      return NextResponse.json(
        {
          error: isVideo
            ? "Ukuran video maksimal 25 MB. Untuk video lebih besar, gunakan Cloudinary atau link YouTube."
            : "Ukuran gambar maksimal 5 MB.",
        },
        { status: 400 }
      );
    }

    const bytes = Buffer.from(await file.arrayBuffer());
    const originalName = (file.name || `${safeFolder}${ext}`).slice(0, 120);

    // Tier 1: Cloudinary CDN
    const cloudResult = await uploadToCloudinary(
      bytes,
      file.type,
      safeFolder,
      isVideo ? "video" : "image"
    );
    if (cloudResult) {
      await recordToLibrary({
        id: `media-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`,
        url: cloudResult.url,
        mediaType: isVideo ? "video" : "image",
        name: originalName,
        folder: safeFolder,
        storage: "cloudinary",
        publicId: cloudResult.publicId,
        bytes: bytes.length,
        createdBy: user.nama,
        createdAt: new Date().toISOString(),
      });
      return NextResponse.json(
        {
          ok: true,
          url: cloudResult.url,
          publicId: cloudResult.publicId,
          storage: "cloudinary",
          mediaType: isVideo ? "video" : "image",
        },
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
      const localUrl = `/uploads/${filename}`;
      await recordToLibrary({
        id: `media-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`,
        url: localUrl,
        mediaType: isVideo ? "video" : "image",
        name: originalName,
        folder: safeFolder,
        storage: "local",
        bytes: bytes.length,
        createdBy: user.nama,
        createdAt: new Date().toISOString(),
      });
      return NextResponse.json(
        {
          ok: true,
          url: localUrl,
          storage: "local",
          mediaType: isVideo ? "video" : "image",
        },
        { status: 201 }
      );
    } catch {
      if (isVideo) {
        return NextResponse.json(
          {
            error:
              "Upload file video langsung di Vercel membutuhkan variabel CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, & CLOUDINARY_API_SECRET di Environment Variables Vercel. Alternatif cepat: gunakan tab Link YouTube.",
          },
          { status: 413 }
        );
      }
      // Tier 3: Fallback inline untuk hosting serverless read-only (mis. Vercel tanpa Cloudinary)
      if (bytes.length > MAX_INLINE_FALLBACK_BYTES) {
        return NextResponse.json(
          {
            error:
              "Ukuran gambar masih > 1.2 MB untuk mode serverless tanpa Cloudinary. Kompres gambar atau tambahkan env CLOUDINARY_* di Vercel.",
          },
          { status: 413 }
        );
      }
      const dataUrl = `data:${file.type};base64,${bytes.toString("base64")}`;
      await recordToLibrary({
        id: `media-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`,
        url: dataUrl,
        mediaType: "image",
        name: originalName,
        folder: safeFolder,
        storage: "inline",
        bytes: bytes.length,
        createdBy: user.nama,
        createdAt: new Date().toISOString(),
      });
      return NextResponse.json(
        { ok: true, url: dataUrl, storage: "inline", mediaType: "image" },
        { status: 201 }
      );
    }
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Gagal mengunggah media. Periksa format dan ukuran file.",
      },
      { status: 500 }
    );
  }
}
