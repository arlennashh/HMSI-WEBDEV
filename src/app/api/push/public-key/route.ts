import { NextResponse } from "next/server";
import { getOrCreateVapidKeys } from "@/lib/push";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const keys = await getOrCreateVapidKeys();
    return NextResponse.json(
      { publicKey: keys.publicKey },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch {
    return NextResponse.json(
      { error: "Gagal menyiapkan kunci VAPID push notification." },
      { status: 500 }
    );
  }
}
