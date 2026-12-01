import crypto from "crypto";
import { promises as fs } from "fs";
import path from "path";
import { NextResponse } from "next/server";
import { canManageAttendance, getCurrentUser } from "@/lib/auth";
import { readDb, writeDb, type MediaLibraryItem } from "@/lib/db";

export const dynamic = "force-dynamic";

interface CloudinaryResource {
  public_id: string;
  secure_url: string;
  resource_type: string;
  format?: string;
  bytes?: number;
  created_at?: string;
  folder?: string;
}

function getCloudinaryCredentials() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim() || "";
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim() || "";
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim() || "";
  if (!cloudName || !apiKey || !apiSecret) return null;
  return { cloudName, apiKey, apiSecret };
}

async function fetchCloudinaryLibrary(): Promise<MediaLibraryItem[]> {
  const creds = getCloudinaryCredentials();
  if (!creds) return [];

  const authHeader = `Basic ${Buffer.from(
    `${creds.apiKey}:${creds.apiSecret}`
  ).toString("base64")}`;

  const fetchType = async (
    resourceType: "image" | "video"
  ): Promise<MediaLibraryItem[]> => {
    try {
      const url = `https://api.cloudinary.com/v1_1/${encodeURIComponent(
        creds.cloudName
      )}/resources/${resourceType}?max_results=50`;
      const res = await fetch(url, {
        headers: { Authorization: authHeader },
        cache: "no-store",
      });
      if (!res.ok) return [];
      const json = (await res.json()) as { resources?: CloudinaryResource[] };
      const list = Array.isArray(json.resources) ? json.resources : [];
      return list.map((r) => {
        const parts = r.public_id.split("/");
        const baseName = parts[parts.length - 1] || r.public_id;
        return {
          id: `cld-${resourceType}-${r.public_id}`,
          url: r.secure_url,
          mediaType: resourceType,
          name: r.format ? `${baseName}.${r.format}` : baseName,
          folder: r.folder || (parts.length > 1 ? parts.slice(0, -1).join("/") : "cloudinary"),
          storage: "cloudinary" as const,
          publicId: r.public_id,
          bytes: r.bytes,
          createdAt: r.created_at || new Date().toISOString(),
        };
      });
    } catch {
      return [];
    }
  };

  const [images, videos] = await Promise.all([
    fetchType("image"),
    fetchType("video"),
  ]);
  return [...images, ...videos];
}

async function scanLocalStaticMedia(): Promise<MediaLibraryItem[]> {
  const results: MediaLibraryItem[] = [];
  const dirs = [
    { dir: path.join(process.cwd(), "public", "uploads"), prefix: "/uploads", folder: "uploads" },
    { dir: path.join(process.cwd(), "public", "images"), prefix: "/images", folder: "bawaan" },
  ];

  for (const { dir, prefix, folder } of dirs) {
    try {
      const entries = await fs.readdir(dir);
      for (const file of entries) {
        const lower = file.toLowerCase();
        const isImg = /\.(jpg|jpeg|png|webp|gif|svg)$/.test(lower);
        const isVid = /\.(mp4|webm|mov)$/.test(lower);
        if (!isImg && !isVid) continue;
        try {
          const stat = await fs.stat(path.join(dir, file));
          results.push({
            id: `local-${folder}-${file}`,
            url: `${prefix}/${file}`,
            mediaType: isVid ? "video" : "image",
            name: file,
            folder,
            storage: "local",
            bytes: stat.size,
            createdAt: stat.mtime.toISOString(),
          });
        } catch {
          // ignore stat errors
        }
      }
    } catch {
      // folder may not exist yet
    }
  }
  return results;
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user || !canManageAttendance(user.role)) {
    return NextResponse.json(
      { error: "Hanya Admin/Superadmin yang dapat mengakses Cloud Media Library." },
      { status: 403 }
    );
  }

  const creds = getCloudinaryCredentials();
  const [cloudItems, localItems, db] = await Promise.all([
    fetchCloudinaryLibrary(),
    scanLocalStaticMedia(),
    readDb(),
  ]);

  const dbItems = Array.isArray(db.mediaLibrary) ? db.mediaLibrary : [];

  // Deduplicate by URL, prioritizing Cloudinary > DB > Local
  const byUrl = new Map<string, MediaLibraryItem>();
  for (const item of [...localItems, ...dbItems, ...cloudItems]) {
    if (!item.url) continue;
    const prev = byUrl.get(item.url);
    if (!prev || item.storage === "cloudinary") {
      byUrl.set(item.url, item);
    }
  }

  const items = Array.from(byUrl.values()).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  return NextResponse.json(
    {
      cloudinaryConfigured: Boolean(creds),
      cloudName: creds?.cloudName || null,
      items,
    },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || !canManageAttendance(user.role)) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  try {
    const body = (await request.json()) as Partial<MediaLibraryItem>;
    const url = typeof body.url === "string" ? body.url.trim() : "";
    if (!url) {
      return NextResponse.json({ error: "URL media wajib diisi." }, { status: 400 });
    }

    const db = await readDb();
    const list = Array.isArray(db.mediaLibrary) ? db.mediaLibrary : [];
    const item: MediaLibraryItem = {
      id: `media-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`,
      url,
      mediaType: body.mediaType === "video" ? "video" : "image",
      name: String(body.name || "media").slice(0, 120),
      folder: String(body.folder || "hero").slice(0, 60),
      storage:
        body.storage === "cloudinary" ||
        body.storage === "local" ||
        body.storage === "inline"
          ? body.storage
          : "external",
      publicId: typeof body.publicId === "string" ? body.publicId : undefined,
      bytes: typeof body.bytes === "number" ? body.bytes : undefined,
      createdBy: user.nama,
      createdAt: new Date().toISOString(),
    };

    db.mediaLibrary = [item, ...list.filter((m) => m.url !== url)].slice(0, 120);
    await writeDb(db);

    return NextResponse.json({ ok: true, item }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Gagal menyimpan media ke library." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "superadmin") {
    return NextResponse.json(
      { error: "Hanya Superadmin yang dapat menghapus media dari Cloud Library." },
      { status: 403 }
    );
  }

  const { searchParams } = new URL(request.url);
  const urlParam = searchParams.get("url")?.trim() || "";
  const publicId = searchParams.get("publicId")?.trim() || "";
  const mediaType = searchParams.get("mediaType") === "video" ? "video" : "image";

  // Delete from Cloudinary if publicId provided
  const creds = getCloudinaryCredentials();
  if (creds && publicId) {
    try {
      const timestamp = Math.floor(Date.now() / 1000).toString();
      const sigBase = `public_id=${publicId}&timestamp=${timestamp}${creds.apiSecret}`;
      const signature = crypto.createHash("sha1").update(sigBase).digest("hex");

      const fd = new FormData();
      fd.append("public_id", publicId);
      fd.append("api_key", creds.apiKey);
      fd.append("timestamp", timestamp);
      fd.append("signature", signature);

      await fetch(
        `https://api.cloudinary.com/v1_1/${encodeURIComponent(
          creds.cloudName
        )}/${mediaType}/destroy`,
        { method: "POST", body: fd }
      );
    } catch {
      // ignore cloudinary destroy failure
    }
  }

  // Delete from local /uploads if applicable
  if (urlParam.startsWith("/uploads/")) {
    const filename = path.basename(urlParam);
    await fs
      .unlink(path.join(process.cwd(), "public", "uploads", filename))
      .catch(() => undefined);
  }

  // Remove from db.mediaLibrary
  const db = await readDb();
  db.mediaLibrary = (db.mediaLibrary ?? []).filter(
    (m) => m.url !== urlParam && (!publicId || m.publicId !== publicId)
  );
  await writeDb(db);

  return NextResponse.json({ ok: true });
}
