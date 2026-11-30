import React from "react";
import Link from "next/link";
import { ArrowLeft, EyeOff, KeyRound } from "lucide-react";
import { DEFAULT_SITE_VISIBILITY } from "@/data/visibility";

interface HiddenPageNoticeProps {
  sectionName: string;
  message?: string;
}

export function HiddenPageNotice({ sectionName, message }: HiddenPageNoticeProps) {
  const displayMessage =
    message?.trim() || DEFAULT_SITE_VISIBILITY.hiddenMessage;

  return (
    <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
      <div className="liquid-glass-strong rounded-3xl p-8 text-center sm:p-12">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-purple-900 text-white shadow-lg shadow-violet-700/25">
          <EyeOff className="h-8 w-8" />
        </div>

        <span className="mt-5 inline-flex items-center gap-2 rounded-full liquid-glass-subtle px-3.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-violet-800">
          Konten Disembunyikan Sementara
        </span>

        <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          Halaman {sectionName} Belum Ditampilkan
        </h1>

        <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base">
          {displayMessage}
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="btn-purple-glass inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold"
          >
            <ArrowLeft className="h-4 w-4" />
            Kembali ke Beranda
          </Link>
          <Link
            href="/login"
            prefetch={false}
            className="liquid-glass liquid-hover inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-violet-900"
          >
            <KeyRound className="h-4 w-4 text-violet-600" />
            Login Pengurus
          </Link>
        </div>
      </div>
    </section>
  );
}
