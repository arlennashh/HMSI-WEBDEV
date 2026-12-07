"use client";

import React, { useEffect, useMemo, useState } from "react";
import { SmartImage } from "@/components/SmartImage";
import { createPortal } from "react-dom";
import { ShoppingBag, MessageCircle, X, Tag, CheckCircle2 } from "lucide-react";
import type { MerchCategory, MerchItem } from "@/data/extras";
import { LiquidSegmentedControl } from "@/components/LiquidSegmentedControl";
import { MacWindowHeader } from "@/components/MacWindowHeader";

const categoryOptions: readonly { value: "Semua" | MerchCategory; label: string }[] = [
  { value: "Semua", label: "Semua" },
  { value: "PDH & Kemeja", label: "PDH & Kemeja" },
  { value: "Apparel", label: "Apparel" },
  { value: "Aksesoris", label: "Aksesoris" },
  { value: "Layanan Kreatif", label: "Layanan Kreatif" },
];

function formatRupiah(val: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(val);
}

export function MerchClient({ initialItems }: { initialItems: MerchItem[] }) {
  const [category, setCategory] = useState<"Semua" | MerchCategory>("Semua");
  const [selected, setSelected] = useState<MerchItem | null>(null);
  const [size, setSize] = useState("L");
  const [qty, setQty] = useState(1);
  const [buyerName, setBuyerName] = useState("");
  const [buyerNpm, setBuyerNpm] = useState("");
  const [buyerNote, setBuyerNote] = useState("");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!selected) return;
    setSize(selected.sizes[0] || "All Size");
    setQty(1);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelected(null);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [selected]);

  const filtered = useMemo(() => {
    if (category === "Semua") return initialItems;
    return initialItems.filter((item) => item.category === category);
  }, [initialItems, category]);

  const handleOrderWhatsapp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    const total = formatRupiah(selected.price * qty);
    const text = [
      `Halo Bidang BEKRAF HMSI USB YPKP, saya ingin memesan merchandise resmi:`,
      ``,
      `• Produk: ${selected.name}`,
      `• Ukuran/Varian: ${size}`,
      `• Jumlah: ${qty} pcs`,
      `• Estimasi Total: ${total}`,
      `• Nama Pemesan: ${buyerName.trim() || "-"}`,
      `• NPM / Angkatan: ${buyerNpm.trim() || "-"}`,
      buyerNote.trim() ? `• Catatan: ${buyerNote.trim()}` : null,
      ``,
      `Mohon info detail pembayaran & jadwal pengambilan. Terima kasih!`,
    ]
      .filter(Boolean)
      .join("\n");

    const waUrl = `https://wa.me/${selected.waNumber || "6281931390535"}?text=${encodeURIComponent(
      text
    )}`;
    window.open(waUrl, "_blank", "noopener,noreferrer");
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <LiquidSegmentedControl
          options={categoryOptions}
          value={category}
          onChange={setCategory}
          ariaLabel="Filter Kategori Merchandise BEKRAF"
        />
        <span className="liquid-glass-subtle rounded-full px-3.5 py-1.5 font-mono text-xs font-semibold text-violet-800">
          {filtered.length} Produk BEKRAF
        </span>
      </div>

      {filtered.length === 0 ? (
        <div className="mt-8 liquid-glass rounded-3xl p-12 text-center text-sm text-slate-600">
          Belum ada produk di kategori ini.
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => {
            const closed = item.status === "PO Ditutup";
            return (
              <article
                key={item.id}
                className="group liquid-glass liquid-hover flex flex-col overflow-hidden rounded-3xl"
              >
                <div className="relative aspect-[16/10] overflow-hidden bg-violet-100/40">
                  <SmartImage
                    src={item.image}
                    alt={item.name}
                    fill
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <span
                    className={`absolute left-3.5 top-3.5 rounded-full border border-white/30 px-3 py-1 font-mono text-[11px] font-semibold ${
                      item.status === "Ready Stock"
                        ? "bg-emerald-600/90 text-white"
                        : item.status === "Pre-Order Dibuka"
                        ? "bg-violet-700/90 text-white"
                        : "bg-slate-800/85 text-slate-100"
                    }`}
                  >
                    {item.status}
                  </span>
                </div>

                <div className="flex flex-1 flex-col p-6">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1 font-mono font-semibold text-violet-700">
                      <Tag className="h-3 w-3" />
                      {item.category}
                    </span>
                    <span className="font-mono text-sm font-extrabold text-slate-900">
                      {formatRupiah(item.price)}
                    </span>
                  </div>

                  <h3 className="mt-2.5 text-base font-bold leading-snug text-slate-900">
                    {item.name}
                  </h3>
                  <p className="mt-2 flex-1 text-xs leading-relaxed text-slate-600">
                    {item.description}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {item.sizes.map((s) => (
                      <span
                        key={s}
                        className="rounded-lg bg-white/75 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-700 border border-white"
                      >
                        {s}
                      </span>
                    ))}
                  </div>

                  <button
                    type="button"
                    disabled={closed}
                    onClick={() => setSelected(item)}
                    className={`mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full px-4 py-2.5 text-xs font-semibold transition-all ${
                      closed
                        ? "liquid-glass-subtle opacity-60 cursor-not-allowed text-slate-500"
                        : "btn-purple-glass"
                    }`}
                  >
                    <ShoppingBag className="h-3.5 w-3.5" />
                    {closed ? "Pre-Order Ditutup" : "Pesan Sekarang"}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Centered Portaled Order Modal */}
      {mounted &&
        selected &&
        createPortal(
          <div
            className="fixed inset-0 z-[95] flex items-center justify-center bg-violet-950/60 p-4 sm:p-6 backdrop-blur-md"
            onClick={() => setSelected(null)}
            role="dialog"
            aria-modal="true"
            aria-label={`Pesan ${selected.name}`}
          >
            <div
              className="liquid-glass-strong flex max-h-[min(88dvh,760px)] w-full max-w-lg flex-col overflow-hidden rounded-3xl shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="shrink-0">
                <MacWindowHeader
                  title="Formulir Pemesanan — Bidang BEKRAF"
                  rightSlot={
                    <button
                      type="button"
                      onClick={() => setSelected(null)}
                      aria-label="Tutup modal pesanan"
                      className="flex h-7 w-7 items-center justify-center rounded-full bg-white/80 text-slate-600 hover:bg-violet-700 hover:text-white transition-colors"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  }
                />
              </div>

              <form
                onSubmit={handleOrderWhatsapp}
                className="flex-1 overflow-y-auto p-6 space-y-4"
              >
                <div className="flex items-center gap-3.5 rounded-2xl liquid-glass-subtle p-3.5">
                  <SmartImage
                    src={selected.image}
                    alt={selected.name}
                    width={80}
                    height={64}
                    className="h-16 w-20 shrink-0 rounded-xl object-cover"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 line-clamp-2">
                      {selected.name}
                    </p>
                    <p className="mt-1 font-mono text-xs font-extrabold text-violet-700">
                      {formatRupiah(selected.price)} / pcs
                    </p>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                    Pilih Ukuran / Varian
                  </label>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {selected.sizes.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setSize(s)}
                        className={`rounded-xl px-3.5 py-1.5 font-mono text-xs font-bold transition-all ${
                          size === s
                            ? "btn-purple-glass"
                            : "liquid-glass-subtle text-slate-700"
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                      Nama Pemesan
                    </label>
                    <input
                      type="text"
                      required
                      value={buyerName}
                      onChange={(e) => setBuyerName(e.target.value)}
                      placeholder="Nama lengkap kamu"
                      className="macos-input mt-1 w-full rounded-xl px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                      NPM / Angkatan
                    </label>
                    <input
                      type="text"
                      value={buyerNpm}
                      onChange={(e) => setBuyerNpm(e.target.value)}
                      placeholder="Contoh: 2116251029"
                      className="macos-input mt-1 w-full rounded-xl px-3.5 py-2.5 text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3 items-end">
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                      Jumlah
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={50}
                      value={qty}
                      onChange={(e) => setQty(Math.max(1, Number(e.target.value) || 1))}
                      className="macos-input mt-1 w-full rounded-xl px-3.5 py-2.5 font-mono text-sm font-bold"
                    />
                  </div>
                  <div className="col-span-2 rounded-2xl liquid-glass-tinted px-4 py-2.5">
                    <p className="font-mono text-[10px] uppercase text-violet-700">
                      Estimasi Total
                    </p>
                    <p className="font-mono text-base font-extrabold text-slate-900">
                      {formatRupiah(selected.price * qty)}
                    </p>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                    Catatan Tambahan (Opsional)
                  </label>
                  <input
                    type="text"
                    value={buyerNote}
                    onChange={(e) => setBuyerNote(e.target.value)}
                    placeholder="Mis. Nama bordir PDH / lengan panjang"
                    className="macos-input mt-1 w-full rounded-xl px-3.5 py-2.5 text-sm"
                  />
                </div>

                <p className="flex items-start gap-2 text-[11px] text-slate-500">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  Klik tombol di bawah untuk langsung mengirim format pesanan otomatis ke WhatsApp resmi Bidang BEKRAF HMSI.
                </p>

                <button
                  type="submit"
                  className="btn-purple-glass inline-flex w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-xs font-bold"
                >
                  <MessageCircle className="h-4 w-4" />
                  Kirim Pesanan via WhatsApp BEKRAF
                </button>
              </form>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
