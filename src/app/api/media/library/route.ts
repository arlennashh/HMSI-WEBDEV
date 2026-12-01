import crypto from "crypto";
import { promises as fs } from "fs";
import path from "path";
import { NextResponse } from "next/server";
import { canManageAttendance, getCurrentUser } from "@/lib/auth";
import { getCloudinaryConfig } from "@/lib/cloudinary";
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
  return getCloudinaryConfig();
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

function slugifyFilename(input: string): string {
  const withoutExt = input.replace(/\.[^.]+$/, "");
  const cleaned = withoutExt
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);
  return cleaned || `media-${Date.now()}`;
}

async function destroyOnCloudinary(
  creds: { cloudName: string; apiKey: string; apiSecret: string },
  publicId: string,
  mediaType: "image" | "video"
): Promise<void> {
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
    // ignore destroy failure
  }
}

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "superadmin") {
    return NextResponse.json(
      { error: "Hanya Superadmin yang dapat mengubah nama file di Cloud Library." },
      { status: 403 }
    );
  }

  try {
    const body = (await request.json()) as {
      url?: string;
      publicId?: string;
      mediaType?: "image" | "video";
      newName?: string;
    };

    const oldUrl = String(body.url || "").trim();
    const oldPublicId = String(body.publicId || "").trim();
    const mediaType: "image" | "video" =
      body.mediaType === "video" ? "video" : "image";
    const rawNewName = String(body.newName || "").trim().slice(0, 120);

    if (!oldUrl || !rawNewName) {
      return NextResponse.json(
        { error: "URL file dan nama baru wajib diisi." },
        { status: 400 }
      );
    }

    let finalUrl = oldUrl;
    let finalPublicId = oldPublicId || undefined;
    let finalName = rawNewName;

    const creds = getCloudinaryCredentials();
    if (creds && oldPublicId) {
      const parts = oldPublicId.split("/");
      const folderPrefix =
        parts.length > 1 ? `${parts.slice(0, -1).join("/")}/` : "";
      const safeSlug = slugifyFilename(rawNewName);
      const toPublicId = `${folderPrefix}${safeSlug}`;

      if (toPublicId !== oldPublicId) {
        const timestamp = Math.floor(Date.now() / 1000).toString();
        const sigBase = `from_public_id=${oldPublicId}&overwrite=true&timestamp=${timestamp}&to_public_id=${toPublicId}${creds.apiSecret}`;
        const signature = crypto.createHash("sha1").update(sigBase).digest("hex");

        const fd = new FormData();
        fd.append("from_public_id", oldPublicId);
        fd.append("to_public_id", toPublicId);
        fd.append("overwrite", "true");
        fd.append("api_key", creds.apiKey);
        fd.append("timestamp", timestamp);
        fd.append("signature", signature);

        const res = await fetch(
          `https://api.cloudinary.com/v1_1/${encodeURIComponent(
            creds.cloudName
          )}/${mediaType}/rename`,
          { method: "POST", body: fd }
        );
        const json = (await res.json().catch(() => ({}))) as {
          secure_url?: string;
          public_id?: string;
          format?: string;
          error?: { message?: string };
        };

        if (!res.ok || !json.secure_url) {
          return NextResponse.json(
            {
              error:
                json?.error?.message ||
                `Gagal mengubah nama file di Cloudinary (HTTP ${res.status}).`,
            },
            { status: 400 }
          );
        }

        finalUrl = json.secure_url;
        finalPublicId = json.public_id || toPublicId;
        finalName = json.format ? `${safeSlug}.${json.format}` : safeSlug;
      }
    }

    const db = await readDb();
    const list = Array.isArray(db.mediaLibrary) ? db.mediaLibrary : [];
    const existing = list.find(
      (m) => m.url === oldUrl || (oldPublicId && m.publicId === oldPublicId)
    );

    const updatedItem: MediaLibraryItem = existing
      ? {
          ...existing,
          url: finalUrl,
          publicId: finalPublicId,
          name: finalName,
        }
      : {
          id: `media-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`,
          url: finalUrl,
          mediaType,
          name: finalName,
          folder: finalPublicId?.includes("/")
            ? finalPublicId.split("/").slice(0, -1).join("/")
            : "hero",
          storage: finalPublicId ? "cloudinary" : "local",
          publicId: finalPublicId,
          createdBy: user.nama,
          createdAt: new Date().toISOString(),
        };

    db.mediaLibrary = [
      updatedItem,
      ...list.filter(
        (m) =>
          m.url !== oldUrl &&
          m.url !== finalUrl &&
          (!oldPublicId || m.publicId !== oldPublicId)
      ),
    ].slice(0, 120);

    // Keep active heroMedia URL in sync if the renamed file is currently used on main page
    if (db.heroMedia && db.heroMedia.url === oldUrl && finalUrl !== oldUrl) {
      db.heroMedia = { ...db.heroMedia, url: finalUrl };
    }
    if (
      db.heroMedia &&
      db.heroMedia.posterUrl === oldUrl &&
      finalUrl !== oldUrl
    ) {
      db.heroMedia = { ...db.heroMedia, posterUrl: finalUrl };
    }

    await writeDb(db);

    return NextResponse.json({ ok: true, item: updatedItem, oldUrl });
  } catch {
    return NextResponse.json(
      { error: "Gagal mengubah nama file." },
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
  const queryUrl = searchParams.get("url")?.trim() || "";
  const queryPublicId = searchParams.get("publicId")?.trim() || "";
  const queryMediaType: "image" | "video" =
    searchParams.get("mediaType") === "video" ? "video" : "image";

  let targets: { url: string; publicId?: string; mediaType: "image" | "video" }[] =
    [];

  if (queryUrl || queryPublicId) {
    targets = [
      {
        url: queryUrl,
        publicId: queryPublicId || undefined,
        mediaType: queryMediaType,
      },
    ];
  } else {
    const body = (await request.json().catch(() => ({}))) as {
      items?: { url?: string; publicId?: string; mediaType?: "image" | "video" }[];
    };
    if (Array.isArray(body.items)) {
      targets = body.items
        .filter((i) => Boolean(i?.url || i?.publicId))
        .map((i) => ({
          url: String(i.url || "").trim(),
          publicId: i.publicId ? String(i.publicId).trim() : undefined,
          mediaType: i.mediaType === "video" ? "video" : "image",
        }));
    }
  }

  if (targets.length === 0) {
    return NextResponse.json(
      { error: "Tidak ada file yang dipilih untuk dihapus." },
      { status: 400 }
    );
  }

  const creds = getCloudinaryCredentials();

  await Promise.allSettled(
    targets.map(async (t) => {
      if (creds && t.publicId) {
        await destroyOnCloudinary(creds, t.publicId, t.mediaType);
      }
      if (t.url.startsWith("/uploads/")) {
        const filename = path.basename(t.url);
        await fs
          .unlink(path.join(process.cwd(), "public", "uploads", filename))
          .catch(() => undefined);
      }
    })
  );

  const removedUrls = new Set(targets.map((t) => t.url).filter(Boolean));
  const removedPublicIds = new Set(
    targets.map((t) => t.publicId).filter(Boolean) as string[]
  );

  const db = await readDb();
  db.mediaLibrary = (db.mediaLibrary ?? []).filter(
    (m) =>
      !removedUrls.has(m.url) &&
      (!m.publicId || !removedPublicIds.has(m.publicId))
  );
  await writeDb(db);

  return NextResponse.json({ ok: true, deletedCount: targets.length });
}
