import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { canEditMerch } from "@/lib/permissions";
import { readDb, writeDb } from "@/lib/db";
import type { MerchCategory, MerchItem, MerchStatus } from "@/data/extras";

export async function GET() {
  const db = await readDb();
  if (db.siteVisibility?.hideMerch) {
    const user = await getCurrentUser();
    if (!user || user.role === "calon_pengurus") {
      return NextResponse.json({ merchItems: [], hidden: true });
    }
  }
  return NextResponse.json({ merchItems: db.merchItems });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || !canEditMerch(user)) {
    return NextResponse.json(
      { error: "Hanya pengurus Bidang BEKRAF yang dapat mengelola Merch BEKRAF." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const name = String(body?.name || "").trim();
    const category = String(body?.category || "PDH & Kemeja") as MerchCategory;
    const price = Math.max(0, Number(body?.price) || 0);
    const status = String(body?.status || "Pre-Order Dibuka") as MerchStatus;
    const sizesRaw = Array.isArray(body?.sizes)
      ? body.sizes.map(String)
      : String(body?.sizes || "S, M, L, XL")
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);
    const image = String(body?.image || "/images/hero-hmsi.jpg").trim();
    const description = String(body?.description || "").trim();
    const waNumber = String(body?.waNumber || "6281931390535").replace(/\D/g, "") || "6281931390535";

    if (!name || price <= 0) {
      return NextResponse.json(
        { error: "Nama produk dan harga (> 0) wajib diisi." },
        { status: 400 }
      );
    }

    const db = await readDb();
    const id = String(body?.id || "").trim();
    const item: MerchItem = {
      id: id || `merch-${Date.now()}`,
      name,
      category,
      price,
      status,
      sizes: sizesRaw.length > 0 ? sizesRaw : ["All Size"],
      image,
      description: description || "Merchandise resmi Bidang BEKRAF HMSI USB YPKP Bandung.",
      waNumber,
    };

    const existingIdx = id ? db.merchItems.findIndex((m) => m.id === id) : -1;
    if (existingIdx >= 0) {
      db.merchItems[existingIdx] = item;
    } else {
      db.merchItems.unshift(item);
    }

    await writeDb(db);
    return NextResponse.json({ ok: true, item }, { status: existingIdx >= 0 ? 200 : 201 });
  } catch {
    return NextResponse.json({ error: "Gagal menyimpan produk merchandise." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const user = await getCurrentUser();
  if (!user || !canEditMerch(user)) {
    return NextResponse.json(
      { error: "Hanya pengurus Bidang BEKRAF yang dapat menghapus produk merchandise." },
      { status: 403 }
    );
  }
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "ID wajib disertakan." }, { status: 400 });
  }
  const db = await readDb();
  db.merchItems = db.merchItems.filter((m) => m.id !== id);
  await writeDb(db);
  return NextResponse.json({ ok: true });
}
