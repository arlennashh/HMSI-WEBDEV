import { NextResponse } from "next/server";
import { getCurrentUser, isPengurusMember } from "@/lib/auth";
import { canEditKas } from "@/lib/permissions";
import { readDb, writeDb } from "@/lib/db";
import type { FinanceRecord, FinanceType, KasPayment } from "@/data/extras";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isPengurusMember(user.role)) {
    return NextResponse.json({ error: "Akses khusus pengurus aktif." }, { status: 403 });
  }
  const db = await readDb();
  return NextResponse.json({
    financeLogs: db.financeLogs,
    kasPayments: db.kasPayments,
  });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || !canEditKas(user)) {
    return NextResponse.json(
      {
        error:
          "Hanya Bendahara Umum (Ariena Amarantha) yang dapat mengubah data kas & keuangan.",
      },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const db = await readDb();

    // Action A: Toggle/Set Kas Bulanan Pengurus
    if (body?.action === "set_kas") {
      const userId = String(body?.userId || "").trim();
      const month = String(body?.month || "").trim();
      const status = body?.status === "Lunas" ? "Lunas" : "Belum";
      const amount = Math.max(0, Number(body?.amount) || 10000);

      if (!userId || !month) {
        return NextResponse.json(
          { error: "Data pengurus dan bulan kas wajib diisi." },
          { status: 400 }
        );
      }

      const existingIdx = db.kasPayments.findIndex(
        (k) => k.userId === userId && k.month === month
      );
      const record: KasPayment = {
        id: existingIdx >= 0 ? db.kasPayments[existingIdx].id : `kas-${userId}-${month}`,
        userId,
        month,
        amount,
        status,
        paidAt: status === "Lunas" ? new Date().toISOString().slice(0, 10) : "",
        updatedBy: user.nama,
      };

      if (existingIdx >= 0) {
        db.kasPayments[existingIdx] = record;
      } else {
        db.kasPayments.push(record);
      }

      await writeDb(db);
      return NextResponse.json({ ok: true, kasPayment: record });
    }

    // Action B: Add Finance Log (Pemasukan / Pengeluaran)
    const date = String(body?.date || new Date().toISOString().slice(0, 10)).trim();
    const type: FinanceType =
      body?.type === "Pengeluaran" ? "Pengeluaran" : "Pemasukan";
    const category = String(body?.category || "Operasional").trim();
    const title = String(body?.title || "").trim();
    const amount = Number(body?.amount || 0);
    const note = String(body?.note || "").trim();

    if (!title || amount <= 0) {
      return NextResponse.json(
        { error: "Keterangan dan nominal (> 0) wajib diisi." },
        { status: 400 }
      );
    }

    const record: FinanceRecord = {
      id: `fin-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      date,
      type,
      category,
      title,
      amount,
      note,
      recordedBy: user.nama,
      createdAt: new Date().toISOString(),
    };

    db.financeLogs.unshift(record);
    await writeDb(db);
    return NextResponse.json({ ok: true, record }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Gagal menyimpan data keuangan." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const user = await getCurrentUser();
  if (!user || !canEditKas(user)) {
    return NextResponse.json(
      { error: "Hanya Bendahara Umum (Ariena Amarantha) yang dapat menghapus data keuangan." },
      { status: 403 }
    );
  }
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "ID wajib disertakan." }, { status: 400 });
  }
  const db = await readDb();
  db.financeLogs = db.financeLogs.filter((f) => f.id !== id);
  await writeDb(db);
  return NextResponse.json({ ok: true });
}
