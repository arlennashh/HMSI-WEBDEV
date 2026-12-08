"use client";

import React, { useState } from "react";
import {
  Award,
  CheckCircle2,
  Loader2,
  Search,
  ShieldAlert,
  ShieldCheck,
  X,
} from "lucide-react";
import type { CertificateRecord } from "@/data/extras";
import { MacWindowHeader } from "@/components/MacWindowHeader";
import { CopyButton } from "@/components/CopyButton";

const SAMPLE_CERT_CODE = "HMSI/CERT/2026/001";

export function CertificateVerifyClient({ totalIssued }: { totalIssued: number }) {
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<CertificateRecord | null>(null);
  const [error, setError] = useState<string | null>(null);

  const verifyCode = async (raw: string) => {
    const cleaned = raw.trim().toUpperCase();
    if (!cleaned) return;
    setCode(cleaned);
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch(
        `/api/sertifikat?code=${encodeURIComponent(cleaned)}`,
        { cache: "no-store" }
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Sertifikat tidak ditemukan.");
      setResult(json.certificate as CertificateRecord);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Nomor sertifikat tidak terdaftar di database HMSI."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="liquid-glass-strong overflow-hidden rounded-3xl">
        <MacWindowHeader
          title="Verifikasi Keaslian Sertifikat — HMSI USB YPKP"
          rightSlot={
            <span className="font-mono text-[10px] font-semibold text-violet-700">
              {totalIssued} Terdaftar
            </span>
          }
        />

        <div className="p-6 sm:p-8 space-y-5">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-purple-800 text-white shadow-md">
              <Award className="h-5 w-5" />
            </div>
            <div data-allow-copy="true">
              <h2 className="text-base font-bold text-slate-900">
                Cek Nomor Sertifikat Resmi
              </h2>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                Masukkan nomor sertifikat resmi yang tertera pada lembar sertifikat HMSI (contoh:{" "}
                <button
                  type="button"
                  onClick={() => verifyCode(SAMPLE_CERT_CODE)}
                  className="font-mono font-semibold text-violet-700 underline decoration-violet-400/70 underline-offset-2 hover:text-violet-900"
                >
                  {SAMPLE_CERT_CODE}
                </button>
                ) untuk memvalidasi keasliannya.
              </p>
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              verifyCode(code);
            }}
            className="flex flex-col gap-3 sm:flex-row"
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-violet-500" />
              <input
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                aria-label="Nomor Sertifikat Resmi"
                placeholder={`Contoh: ${SAMPLE_CERT_CODE}`}
                className="macos-input w-full rounded-full py-3 pl-10 pr-10 font-mono text-sm uppercase text-slate-900 placeholder:normal-case placeholder:text-slate-400"
              />
              {code && (
                <button
                  type="button"
                  onClick={() => {
                    setCode("");
                    setResult(null);
                    setError(null);
                  }}
                  aria-label="Bersihkan input"
                  className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-slate-400 hover:bg-slate-200/60 hover:text-slate-700"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            <button
              type="submit"
              disabled={loading}
              className="btn-purple-glass inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-semibold disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Memeriksa...
                </>
              ) : (
                <>
                  <ShieldCheck className="h-4 w-4" />
                  Verifikasi
                </>
              )}
            </button>
          </form>

          {error && (
            <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50/95 p-4 text-xs text-rose-800">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
              <div>
                <p className="font-bold">Sertifikat Tidak Ditemukan</p>
                <p className="mt-0.5">{error}</p>
              </div>
            </div>
          )}

          {result && (
            <div
              data-allow-copy="true"
              className="rounded-3xl liquid-glass-tinted p-6 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-violet-200/45 pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-sm">
                    <CheckCircle2 className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-extrabold text-slate-900">
                      Sertifikat Terverifikasi Resmi
                    </p>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2">
                      <p className="font-mono text-xs font-bold text-violet-700">
                        {result.certNumber}
                      </p>
                      <CopyButton value={result.certNumber} label="Salin Nomor" />
                    </div>
                  </div>
                </div>
                <span
                  className={`rounded-full px-3 py-1 font-mono text-xs font-bold ${
                    result.status === "Valid"
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-rose-100 text-rose-800"
                  }`}
                >
                  {result.status === "Valid" ? "ASLI & VALID" : "DICABUT"}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                <div className="rounded-2xl bg-white/75 p-3.5 border border-white">
                  <p className="font-mono text-[10px] uppercase text-slate-500">
                    Nama Penerima
                  </p>
                  <p className="mt-1 text-sm font-bold text-slate-900">
                    {result.recipientName}
                  </p>
                  {result.npm && result.npm !== "-" && (
                    <p className="font-mono text-[11px] text-slate-500">
                      NPM {result.npm}
                    </p>
                  )}
                </div>
                <div className="rounded-2xl bg-white/75 p-3.5 border border-white">
                  <p className="font-mono text-[10px] uppercase text-slate-500">
                    Peran &amp; Penyelenggara
                  </p>
                  <p className="mt-1 text-sm font-bold text-violet-800">
                    {result.role}
                  </p>
                  <p className="text-[11px] text-slate-600">
                    HMSI USB YPKP · Bidang {result.bidang}
                  </p>
                </div>
                <div className="rounded-2xl bg-white/75 p-3.5 border border-white sm:col-span-2">
                  <p className="font-mono text-[10px] uppercase text-slate-500">
                    Kegiatan / Penghargaan
                  </p>
                  <p className="mt-1 text-sm font-bold text-slate-900">
                    {result.eventName}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Tanggal Terbit: {result.issuedDate}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
