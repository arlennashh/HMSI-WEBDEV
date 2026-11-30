import React from "react";
import Link from "next/link";
import { Compass, Home, Layers } from "lucide-react";
import { MacWindowHeader } from "@/components/MacWindowHeader";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-16 sm:px-6 sm:py-24">
      <div className="liquid-glass-strong overflow-hidden rounded-3xl text-center">
        <MacWindowHeader
          title="404 — Halaman Tidak Ditemukan"
          rightSlot={
            <span className="font-mono text-[10px] font-semibold text-violet-700">
              HMSI
            </span>
          }
        />

        <div className="p-8 sm:p-10">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-violet-600 to-purple-800 text-white shadow-lg shadow-violet-700/25">
            <Compass className="h-8 w-8" />
          </div>

          <p className="mt-5 font-mono text-xs font-bold uppercase tracking-widest text-violet-700">
            Error 404
          </p>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Halaman Tidak Ditemukan
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            Alamat yang kamu tuju mungkin sudah dipindahkan, berubah, atau tidak
            tersedia di portal HMSI Universitas Sangga Buana YPKP Bandung.
          </p>

          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              href="/"
              className="btn-purple-glass inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-xs font-bold"
            >
              <Home className="h-4 w-4" />
              Kembali ke Beranda
            </Link>
            <Link
              href="/bidang"
              className="liquid-glass-subtle inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-xs font-bold text-violet-800 hover:bg-white transition-colors"
            >
              <Layers className="h-4 w-4" />
              Jelajahi 5 Bidang
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
