"use client";

import React from "react";
import Link from "next/link";
import { WifiOff, RefreshCw, Home } from "lucide-react";

export default function OfflinePage() {
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center px-4 py-16 text-center">
      <div className="liquid-glass-strong w-full rounded-3xl p-8 sm:p-10">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-100 text-violet-700">
          <WifiOff className="h-8 w-8" />
        </div>
        <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-slate-900">
          Koneksi Internet Terputus
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
          Perangkat kamu sedang offline. Periksa jaringan Wi-Fi atau data seluler,
          lalu muat ulang untuk mengakses konten terbaru HMSI USB YPKP Bandung.
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="btn-purple-glass inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold"
          >
            <RefreshCw className="h-4 w-4" />
            Coba Muat Ulang
          </button>
          <Link
            href="/"
            className="liquid-glass inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-slate-700 hover:text-violet-800"
          >
            <Home className="h-4 w-4" />
            Ke Beranda
          </Link>
        </div>
      </div>
    </div>
  );
}
