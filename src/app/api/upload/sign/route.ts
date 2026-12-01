import crypto from "crypto";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

/**
 * Generates a short-lived Cloudinary upload signature so the browser can upload
 * photos and large videos (up to 100 MB) directly to Cloudinary without hitting
 * Vercel's 4.5 MB serverless request body limit.
 */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Silakan login terlebih dahulu." },
      { status: 401 }
    );
  }

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

  if (!cloudName || !apiKey || !apiSecret) {
    return NextResponse.json({
      configured: false,
    });
  }

  try {
    const body = (await request.json().catch(() => ({}))) as {
      folder?: string;
      resourceType?: "image" | "video";
    };

    const rawFolder = String(body.folder || "hero")
      .replace(/[^a-z0-9_-]/gi, "")
      .toLowerCase();
    const safeFolder = ["avatars", "berita", "proker", "galeri", "hero"].includes(
      rawFolder
    )
      ? rawFolder
      : "general";

    if (user.role === "calon_pengurus" && safeFolder !== "avatars") {
      return NextResponse.json(
        { error: "Calon Pengurus hanya dapat mengunggah foto profil." },
        { status: 403 }
      );
    }

    const resourceType: "image" | "video" =
      body.resourceType === "video" ? "video" : "image";

    if (
      resourceType === "video" &&
      user.role !== "superadmin" &&
      user.role !== "admin"
    ) {
      return NextResponse.json(
        { error: "Hanya Admin/Superadmin yang dapat mengunggah file video." },
        { status: 403 }
      );
    }

    const timestamp = Math.floor(Date.now() / 1000).toString();
    const targetFolder = `hmsi-usb-ypkp/${safeFolder}`;
    const sigBase = `folder=${targetFolder}&timestamp=${timestamp}${apiSecret}`;
    const signature = crypto.createHash("sha1").update(sigBase).digest("hex");

    return NextResponse.json({
      configured: true,
      cloudName,
      apiKey,
      timestamp,
      folder: targetFolder,
      signature,
      resourceType,
      uploadUrl: `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/${resourceType}/upload`,
    });
  } catch {
    return NextResponse.json(
      { error: "Gagal membuat signature upload Cloudinary." },
      { status: 500 }
    );
  }
}
