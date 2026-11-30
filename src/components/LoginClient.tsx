"use client";

import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import dynamic from "next/dynamic";
import {
  KeyRound,
  LogIn,
  Loader2,
  Eye,
  EyeOff,
  QrCode,
  HelpCircle,
  CheckCircle2,
  BookOpen,
  UserCog,
  ShieldCheck,
  ArrowLeft,
  X,
} from "lucide-react";
import { HmsiLogo } from "@/components/Logo";
import { MacWindowHeader } from "@/components/MacWindowHeader";

const QrScannerBox = dynamic(
  () => import("@/components/QrScannerBox").then((m) => m.QrScannerBox),
  {
    ssr: false,
    loading: () => (
      <div className="rounded-2xl liquid-glass-subtle p-6 text-center text-xs text-slate-500">
        Memuat scanner kamera...
      </div>
    ),
  }
);

type OnboardingStep = "closed" | "ask" | "guide";

export function LoginClient() {
  const identifierInputRef = useRef<HTMLInputElement | null>(null);
  const [mode, setMode] = useState<"password" | "barcode">("password");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [qrCode6, setQrCode6] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Onboarding Popup: Tanya apakah sudah pernah login atau belum
  const [mounted, setMounted] = useState(false);
  const [onboarding, setOnboarding] = useState<OnboardingStep>("ask");

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (onboarding === "closed") return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOnboarding("closed");
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [onboarding]);

  const closeOnboardingAndFocus = () => {
    setOnboarding("closed");
    setTimeout(() => {
      identifierInputRef.current?.focus();
    }, 60);
  };

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Login gagal.");

      window.dispatchEvent(new Event("hmsi-auth-change"));
      window.location.replace("/portal");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login gagal.");
      setLoading(false);
    }
  };

  const submitBarcodeLogin = async (payload: {
    qrPayload?: string;
    identifier?: string;
    code?: string;
  }) => {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/qr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Login Barcode gagal.");

      window.dispatchEvent(new Event("hmsi-auth-change"));
      window.location.replace("/portal");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login Barcode gagal.");
      setLoading(false);
    }
  };

  const handleManualBarcodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitBarcodeLogin({ identifier, code: qrCode6 });
  };

  return (
    <div className="mx-auto max-w-xl px-4 py-10 sm:px-6 sm:py-16">
      <div className="liquid-glass-strong overflow-hidden rounded-3xl">
        <MacWindowHeader
          title="Login — Portal Pengurus HMSI"
          rightSlot={
            <button
              type="button"
              onClick={() => setOnboarding("guide")}
              className="inline-flex items-center gap-1 rounded-full bg-violet-600/12 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-violet-700 hover:bg-violet-600 hover:text-white transition-colors"
              title="Buka Panduan Login"
            >
              <HelpCircle className="h-3 w-3" />
              Panduan
            </button>
          }
        />

        <div className="p-6 sm:p-8">
          <div className="flex items-center gap-3.5">
            <HmsiLogo className="h-12 w-12" />
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
                Login Portal HMSI
              </h1>
              <p className="text-xs text-slate-500">
                Pengurus & Calon Pengurus (Maba) · Masuk via NPM, NPP, atau Barcode 30 detik
              </p>
            </div>
          </div>

          {/* Segmented Login Mode */}
          <div className="mt-6 grid grid-cols-2 gap-1 rounded-full macos-segmented p-1">
            <button
              type="button"
              onClick={() => {
                setMode("password");
                setError(null);
              }}
              className={`inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold transition-all ${
                mode === "password"
                  ? "bg-white text-violet-800 shadow-xs ring-1 ring-violet-200/70"
                  : "text-slate-600 hover:text-violet-800"
              }`}
            >
              <KeyRound className="h-3.5 w-3.5" />
              NPM / NPP
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("barcode");
                setError(null);
              }}
              className={`inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold transition-all ${
                mode === "barcode"
                  ? "bg-white text-violet-800 shadow-xs ring-1 ring-violet-200/70"
                  : "text-slate-600 hover:text-violet-800"
              }`}
            >
              <QrCode className="h-3.5 w-3.5" />
              Login Barcode (30s)
            </button>
          </div>

          {error && (
            <div className="mt-5 rounded-2xl border border-rose-200 bg-rose-50/90 px-4 py-3 text-xs font-semibold text-rose-700">
              {error}
            </div>
          )}

          {mode === "password" ? (
            <form onSubmit={handlePasswordLogin} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="login-id"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-700"
                >
                  NPM atau NPP Pengurus
                </label>
                <input
                  ref={identifierInputRef}
                  id="login-id"
                  type="text"
                  required
                  autoComplete="username"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="Contoh: 2116251029 atau 1.3.24.05.10"
                  className="macos-input mt-1.5 w-full rounded-xl px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400"
                />
                <p className="mt-1.5 text-[11px] text-slate-500">
                  Juga mendukung email pribadi jika sudah kamu tambahkan di menu Profil Saya.
                </p>
              </div>

              <div>
                <label
                  htmlFor="login-pass"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-700"
                >
                  Kata Sandi
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="login-pass"
                    type={showPass ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan kata sandi"
                    className="macos-input w-full rounded-xl py-3 pl-4 pr-11 text-sm text-slate-900 placeholder:text-slate-400"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((prev) => !prev)}
                    aria-label="Tampilkan atau sembunyikan kata sandi"
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-500 hover:text-violet-700"
                  >
                    {showPass ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn-purple-glass mt-2 inline-flex w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Memverifikasi...
                  </>
                ) : (
                  <>
                    <LogIn className="h-4 w-4" />
                    Login
                  </>
                )}
              </button>
            </form>
          ) : (
            <div className="mt-6 space-y-5">
              <QrScannerBox
                title="Scan Barcode Login (Rotasi 30 Detik)"
                helperText="Scan Kartu Barcode Login dari perangkat lain yang sudah login atau dari Superadmin HMSI."
                onScan={(qrPayload) => submitBarcodeLogin({ qrPayload })}
              />

              <div className="relative flex items-center justify-center">
                <div className="w-full border-t border-violet-200/60" />
                <span className="absolute bg-white/85 px-3 font-mono text-[10px] font-semibold uppercase text-slate-500 rounded-full">
                  atau masukkan kode 6 digit
                </span>
              </div>

              <form onSubmit={handleManualBarcodeSubmit} className="space-y-3">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="NPM / NPP"
                    className="macos-input rounded-xl px-3.5 py-2.5 text-sm"
                  />
                  <input
                    type="text"
                    required
                    maxLength={7}
                    value={qrCode6}
                    onChange={(e) => setQrCode6(e.target.value)}
                    placeholder="Kode 6 Digit (30 detik)"
                    className="macos-input rounded-xl px-3.5 py-2.5 font-mono text-sm tracking-widest"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="btn-purple-glass inline-flex w-full items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold disabled:opacity-60"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Memverifikasi Barcode...
                    </>
                  ) : (
                    <>
                      <QrCode className="h-4 w-4" />
                      Login dengan Barcode
                    </>
                  )}
                </button>
              </form>
            </div>
          )}

          {/* Subtle Trigger to Re-open Login Guide */}
          <div className="mt-6 border-t border-violet-200/45 pt-4 text-center">
            <button
              type="button"
              onClick={() => setOnboarding("guide")}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-violet-700 hover:underline"
            >
              <BookOpen className="h-3.5 w-3.5" />
              Baru pertama kali login? Lihat panduan login & ganti password
            </button>
          </div>
        </div>
      </div>

      {/* CENTERED ONBOARDING POPUP: TANYA SUDAH PERNAH LOGIN ATAU BELUM */}
      {mounted &&
        onboarding !== "closed" &&
        createPortal(
          <div
            className="fixed inset-0 z-[95] flex items-center justify-center bg-violet-950/60 p-4 sm:p-6 backdrop-blur-md"
            role="dialog"
            aria-modal="true"
            aria-label="Panduan Login Portal HMSI"
          >
            <div
              className="liquid-glass-strong flex max-h-[min(88dvh,760px)] w-full max-w-lg flex-col overflow-hidden rounded-3xl shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="shrink-0">
                <MacWindowHeader
                  title={
                    onboarding === "ask"
                      ? "Konfirmasi Login — HMSI USB YPKP"
                      : "Panduan Login Pertama Kali"
                  }
                  rightSlot={
                    <button
                      type="button"
                      onClick={closeOnboardingAndFocus}
                      aria-label="Tutup panduan"
                      className="flex h-7 w-7 items-center justify-center rounded-full bg-white/80 text-slate-600 hover:bg-violet-700 hover:text-white transition-colors"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  }
                />
              </div>

              <div className="flex-1 overflow-y-auto overscroll-contain p-6 sm:p-7">
                {onboarding === "ask" ? (
                  <div className="text-center">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-purple-800 text-white shadow-lg shadow-violet-700/25">
                      <HelpCircle className="h-7 w-7" />
                    </div>
                    <h2 className="mt-4 text-xl font-extrabold text-slate-900">
                      Sudah Pernah Login Sebelumnya?
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      Jika kamu sudah pernah login, kamu bisa langsung masuk seperti biasa.
                      Jika belum pernah, kami akan tampilkan panduan langkah-langkah login,
                      password awal, dan cara mengganti info akun kamu.
                    </p>

                    <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
                      <button
                        type="button"
                        onClick={closeOnboardingAndFocus}
                        className="btn-purple-glass inline-flex flex-1 items-center justify-center gap-2 rounded-full px-5 py-3 text-xs font-bold"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Sudah Pernah Login
                      </button>
                      <button
                        type="button"
                        onClick={() => setOnboarding("guide")}
                        className="liquid-glass-subtle inline-flex flex-1 items-center justify-center gap-2 rounded-full px-5 py-3 text-xs font-bold text-violet-800 hover:bg-white transition-colors"
                      >
                        <BookOpen className="h-4 w-4" />
                        Belum, Lihat Panduan
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div>
                      <h2 className="text-lg font-extrabold text-slate-900">
                        Panduan Login Pertama Kali
                      </h2>
                      <p className="mt-1 text-xs text-slate-600">
                        Ikuti 3 langkah berikut untuk masuk dan mengamankan akun pengurus HMSI kamu:
                      </p>
                    </div>

                    {/* Step 1: Langkah Login */}
                    <div className="liquid-glass-subtle rounded-2xl p-4 space-y-1.5">
                      <div className="flex items-center gap-2 text-xs font-bold text-violet-800">
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-violet-600 text-[10px] font-bold text-white">
                          1
                        </span>
                        Langkah-Langkah Login
                      </div>
                      <ul className="space-y-1 pl-7 text-xs leading-relaxed text-slate-600 list-disc">
                        <li>
                          Isi kolom identitas dengan <strong>NPM</strong> (mis.{" "}
                          <code className="font-mono text-violet-700">2116251029</code>) atau{" "}
                          <strong>NPP</strong> (mis.{" "}
                          <code className="font-mono text-violet-700">1.3.24.05.10</code>) kamu
                          yang terdaftar di SK Pengurus.
                        </li>
                        <li>
                          Masukkan kata sandi awal di bawah, lalu klik tombol <strong>Login</strong>.
                        </li>
                        <li>
                          Kamu juga bisa login cepat melalui tab{" "}
                          <strong>Login Barcode (30s)</strong> dengan memindai QR Login dari
                          perangkat lain atau memasukkan kode 6 digit aktif.
                        </li>
                      </ul>
                    </div>

                    {/* Step 2: Password Awal */}
                    <div className="liquid-glass-subtle rounded-2xl p-4 space-y-2">
                      <div className="flex items-center gap-2 text-xs font-bold text-violet-800">
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-violet-600 text-[10px] font-bold text-white">
                          2
                        </span>
                        Kata Sandi Awal (Default)
                      </div>
                      <div className="grid grid-cols-1 gap-2 pl-1">
                        <div className="flex items-center justify-between gap-2 rounded-xl bg-white/75 px-3 py-2 text-xs">
                          <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                            <KeyRound className="h-3.5 w-3.5 text-violet-600" />
                            Pengurus / Staff / Ketua Sub Bidang
                          </span>
                          <code className="rounded-md bg-violet-600/15 px-2 py-0.5 font-mono font-bold text-violet-800">
                            hmsi2026
                          </code>
                        </div>
                        <div className="flex items-center justify-between gap-2 rounded-xl bg-white/75 px-3 py-2 text-xs">
                          <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                            <UserCog className="h-3.5 w-3.5 text-violet-600" />
                            Ketua Bidang / Bendahara (Admin)
                          </span>
                          <code className="rounded-md bg-violet-600/15 px-2 py-0.5 font-mono font-bold text-violet-800">
                            admin123
                          </code>
                        </div>
                        <div className="flex items-center justify-between gap-2 rounded-xl bg-white/75 px-3 py-2 text-xs">
                          <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                            <ShieldCheck className="h-3.5 w-3.5 text-violet-600" />
                            Pimpinan Inti / Pengelola Web (Superadmin)
                          </span>
                          <code className="rounded-md bg-violet-600/15 px-2 py-0.5 font-mono font-bold text-violet-800">
                            superadmin123
                          </code>
                        </div>
                      </div>
                    </div>

                    {/* Step 3: Cara Mengganti Password & Info Login */}
                    <div className="liquid-glass-subtle rounded-2xl p-4 space-y-1.5">
                      <div className="flex items-center gap-2 text-xs font-bold text-violet-800">
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-violet-600 text-[10px] font-bold text-white">
                          3
                        </span>
                        Cara Mengganti Password & Info Login
                      </div>
                      <ul className="space-y-1 pl-7 text-xs leading-relaxed text-slate-600 list-disc">
                        <li>
                          Setelah masuk ke <strong>Portal</strong>, buka tab{" "}
                          <strong>Profil Saya</strong>.
                        </li>
                        <li>
                          Di sana kamu dapat menambahkan <strong>Email Pribadi</strong> (bisa
                          dipakai untuk login), mengunggah <strong>Foto Profil</strong>, melengkapi{" "}
                          <strong>No. HP, Bio & Media Sosial</strong>, serta mengisi{" "}
                          <strong>Kata Sandi Baru</strong> lalu klik{" "}
                          <strong>Simpan Perubahan</strong>.
                        </li>
                        <li>
                          Demi keamanan, segera ganti kata sandi default setelah login pertama kali.
                          Sesi login berlaku <strong>1 minggu (7 hari)</strong> — jika akun/website
                          tidak dibuka lebih dari 1 minggu, kamu akan diminta login kembali.
                        </li>
                      </ul>
                    </div>

                    <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-between">
                      <button
                        type="button"
                        onClick={() => setOnboarding("ask")}
                        className="liquid-glass-subtle inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-white transition-colors"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        Kembali
                      </button>
                      <button
                        type="button"
                        onClick={closeOnboardingAndFocus}
                        className="btn-purple-glass inline-flex items-center justify-center gap-1.5 rounded-full px-6 py-2.5 text-xs font-bold"
                      >
                        <LogIn className="h-3.5 w-3.5" />
                        Mengerti, Lanjut Login
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
