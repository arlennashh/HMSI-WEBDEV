import { NextResponse } from "next/server";
import { getStorageMode } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const hasCloudinary = Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );

  return NextResponse.json({
    ok: true,
    service: "hmsi-usb-ypkp-web",
    storage: getStorageMode(),
    uploadStorage: hasCloudinary ? "cloudinary" : "local-or-inline",
    timestamp: new Date().toISOString(),
  });
}
