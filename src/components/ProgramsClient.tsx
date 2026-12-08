"use client";

import React, { useEffect, useMemo, useState } from "react";
import { SmartImage } from "@/components/SmartImage";
import { createPortal } from "react-dom";
import {
  Calendar,
  MapPin,
  Users,
  Search,
  CheckCircle2,
  X,
  ArrowUpRight,
} from "lucide-react";
import { programs as fallbackPrograms, type Program, type ProgramStatus } from "@/data/programs";
import { MacWindowHeader } from "@/components/MacWindowHeader";
import { LiquidSegmentedControl } from "@/components/LiquidSegmentedControl";

const statusOptions: readonly { value: "Semua" | ProgramStatus; label: string }[] = [
  { value: "Semua", label: "Semua" },
  { value: "Akan Datang", label: "Akan Datang" },
  { value: "Berjalan", label: "Berjalan" },
  { value: "Terlaksana", label: "Terlaksana" },
];

interface ProgramsClientProps {
  initialPrograms?: Program[];
  initialProgramId?: string;
  initialBidang?: string;
}

export function ProgramsClient({
  initialPrograms,
  initialProgramId,
  initialBidang,
}: ProgramsClientProps) {
  const programs = initialPrograms ?? fallbackPrograms;
  const [statusFilter, setStatusFilter] = useState<"Semua" | ProgramStatus>("Semua");
  const [bidangFilter, setBidangFilter] = useState<string>(() => {
    if (
      initialBidang &&
      programs.some((p) => p.bidang.toLowerCase() === initialBidang.toLowerCase())
    ) {
      const matched = programs.find(
        (p) => p.bidang.toLowerCase() === initialBidang.toLowerCase()
      );
      return matched ? matched.bidang : "Semua";
    }
    return "Semua";
  });
  const [query, setQuery] = useState("");
  const [selectedProgram, setSelectedProgram] = useState<Program | null>(() => {
    if (!initialProgramId) return null;
    return programs.find((p) => p.id === initialProgramId) ?? null;
  });
  const [registeredIds, setRegisteredIds] = useState<string[]>([]);
  const [regName, setRegName] = useState("");
  const [regNim, setRegNim] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPhone, setRegPhone] = useState("");
  const [regBusy, setRegBusy] = useState(false);
  const [regError, setRegError] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!initialProgramId) return;
    const target = programs.find((p) => p.id === initialProgramId);
    if (target) setSelectedProgram(target);
  }, [initialProgramId, programs]);

  useEffect(() => {
    if (!selectedProgram) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedProgram(null);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [selectedProgram]);

  const bidangOptions = useMemo(() => {
    const unique = Array.from(new Set(programs.map((p) => p.bidang)));
    return ["Semua", ...unique];
  }, [programs]);

  const filtered = useMemo(() => {
    return programs.filter((p) => {
      const matchStatus = statusFilter === "Semua" || p.status === statusFilter;
      const matchBidang = bidangFilter === "Semua" || p.bidang === bidangFilter;
      const q = query.trim().toLowerCase();
      const matchQuery =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      return matchStatus && matchBidang && matchQuery;
    });
  }, [statusFilter, bidangFilter, query, programs]);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProgram) return;
    if (!regName.trim() || !regEmail.trim()) return;
    setRegBusy(true);
    setRegError(null);
    try {
      const res = await fetch("/api/proker/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          programId: selectedProgram.id,
          name: regName.trim(),
          npm: regNim.trim() || "-",
          email: regEmail.trim(),
          phone: regPhone.trim() || "-",
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal menyimpan pendaftaran.");
      setRegisteredIds((prev) =>
        prev.includes(selectedProgram.id) ? prev : [...prev, selectedProgram.id]
      );
      setRegName("");
      setRegNim("");
      setRegEmail("");
      setRegPhone("");
    } catch (err) {
      setRegError(
        err instanceof Error ? err.message : "Gagal menyimpan pendaftaran."
      );
    } finally {
      setRegBusy(false);
    }
  };

  return (
    <div>
      {/* Liquid Glass Filter Toolbar */}
      <div className="liquid-glass-strong rounded-2xl p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          {/* Proportional Animated Liquid Glass Status Filter */}
          <LiquidSegmentedControl
            options={statusOptions}
            value={statusFilter}
            onChange={setStatusFilter}
            ariaLabel="Filter Status Program Kerja"
            stretchMobile
          />

          {/* Search & Bidang */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <select
              value={bidangFilter}
              onChange={(e) => setBidangFilter(e.target.value)}
              aria-label="Filter Bidang"
              className="macos-input rounded-full px-4 py-2 text-xs font-semibold text-slate-700"
            >
              {bidangOptions.map((b) => (
                <option key={b} value={b}>
                  {b === "Semua" ? "Semua Bidang" : `Bidang ${b}`}
                </option>
              ))}
            </select>

            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-violet-500" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari proker atau event..."
                className="macos-input w-full rounded-full py-2 pl-9 pr-4 text-xs text-slate-800 placeholder:text-slate-400 sm:w-56"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Results Grid */}
      {filtered.length === 0 ? (
        <div className="mt-10 liquid-glass rounded-3xl p-12 text-center">
          <p className="text-sm font-medium text-slate-700">
            Tidak ada program kerja yang cocok dengan filter tersebut.
          </p>
          <button
            type="button"
            onClick={() => {
              setStatusFilter("Semua");
              setBidangFilter("Semua");
              setQuery("");
            }}
            className="mt-3 text-xs font-semibold text-violet-700 hover:underline"
          >
            Reset filter
          </button>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((program) => {
            const isRegistered = registeredIds.includes(program.id);
            return (
              <article
                key={program.id}
                className="group liquid-glass liquid-hover flex flex-col overflow-hidden rounded-3xl"
              >
                <div className="relative aspect-[16/10] overflow-hidden bg-violet-100/40">
                  <SmartImage
                    src={program.image}
                    alt={program.title}
                    fill
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <span
                    className={`absolute left-3.5 top-3.5 rounded-full border border-white/30 px-3 py-1 font-mono text-[11px] font-semibold ${
                      program.status === "Akan Datang"
                        ? "bg-violet-700/85 text-white"
                        : program.status === "Berjalan"
                        ? "bg-emerald-600/85 text-white"
                        : "bg-slate-900/75 text-slate-100"
                    }`}
                  >
                    {program.status}
                  </span>
                </div>

                <div className="flex flex-1 flex-col p-6">
                  <div className="flex items-center gap-2 font-mono text-xs text-violet-700">
                    <span className="font-semibold">Bidang {program.bidang}</span>
                    <span className="text-slate-300">•</span>
                    <span className="text-slate-500">{program.category}</span>
                  </div>

                  <h3 className="mt-2.5 text-lg font-bold leading-snug text-slate-900">
                    {program.title}
                  </h3>
                  <p className="mt-2.5 flex-1 text-sm leading-relaxed text-slate-600">
                    {program.summary}
                  </p>

                  <div className="mt-5 space-y-1.5 border-t border-violet-200/45 pt-4 text-xs text-slate-600">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-3.5 w-3.5 shrink-0 text-violet-600" />
                      <span>{program.date}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-violet-600" />
                      <span>{program.location}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Users className="h-3.5 w-3.5 shrink-0 text-violet-600" />
                      <span>{program.quota}</span>
                    </div>
                  </div>

                  <div className="mt-5">
                    <button
                      type="button"
                      onClick={() => setSelectedProgram(program)}
                      className={`inline-flex w-full items-center justify-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-semibold transition-all ${
                        isRegistered
                          ? "border border-emerald-200 bg-emerald-50/90 text-emerald-700"
                          : program.registrationOpen
                          ? "btn-purple-glass"
                          : "liquid-glass-subtle text-slate-700 hover:bg-white hover:text-violet-800"
                      }`}
                    >
                      {isRegistered
                        ? "Terdaftar (Lihat Detail)"
                        : program.registrationOpen
                        ? "Lihat Detail & Daftar"
                        : "Lihat Dokumentasi Proker"}
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Centered Viewport Liquid Glass Detail & Registration Sheet */}
      {mounted &&
        selectedProgram &&
        createPortal(
          <div
            className="fixed inset-0 z-[95] flex items-center justify-center bg-violet-950/55 p-4 sm:p-6 backdrop-blur-md"
            onClick={() => setSelectedProgram(null)}
            role="dialog"
            aria-modal="true"
            aria-label={selectedProgram.title}
          >
            <div
              className="liquid-glass-strong flex max-h-[min(86dvh,780px)] w-full max-w-2xl flex-col overflow-hidden rounded-3xl shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="shrink-0">
                <MacWindowHeader
                  title={`Proker Detail — Bidang ${selectedProgram.bidang}`}
                  rightSlot={
                    <button
                      type="button"
                      onClick={() => setSelectedProgram(null)}
                      aria-label="Tutup modal"
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-white/85 text-slate-700 hover:bg-violet-700 hover:text-white transition-colors"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  }
                />
              </div>

              <div className="flex-1 overflow-y-auto overscroll-contain">
                <div className="p-3 pb-0">
                  <div className="relative aspect-[16/8] w-full overflow-hidden rounded-2xl bg-violet-100/40">
                    <SmartImage
                      src={selectedProgram.image}
                      alt={selectedProgram.title}
                      fill
                      sizes="(max-width: 1024px) 100vw, 768px"
                      className="object-cover"
                    />
                  </div>
                </div>

                <div className="p-5 sm:p-7">
                  <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                    <span className="rounded-full bg-violet-600/15 px-2.5 py-0.5 font-semibold text-violet-800">
                      {selectedProgram.status}
                    </span>
                    <span className="font-semibold text-violet-700">
                      Bidang {selectedProgram.bidang}
                    </span>
                    <span className="text-slate-300">•</span>
                    <span className="text-slate-500">{selectedProgram.category}</span>
                  </div>

                  <h2 className="mt-3 text-xl sm:text-2xl font-bold text-slate-900">
                    {selectedProgram.title}
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-slate-600">
                    {selectedProgram.description}
                  </p>

                  <div className="mt-5 grid grid-cols-1 gap-3 rounded-2xl liquid-glass-subtle p-4 sm:grid-cols-3 text-xs">
                    <div>
                      <p className="font-mono text-slate-500">Tanggal</p>
                      <p className="mt-1 font-semibold text-slate-800">
                        {selectedProgram.date}
                      </p>
                    </div>
                    <div>
                      <p className="font-mono text-slate-500">Lokasi</p>
                      <p className="mt-1 font-semibold text-slate-800">
                        {selectedProgram.location}
                      </p>
                    </div>
                    <div>
                      <p className="font-mono text-slate-500">Kuota</p>
                      <p className="mt-1 font-semibold text-slate-800">
                        {selectedProgram.quota}
                      </p>
                    </div>
                  </div>

                  <div className="mt-6">
                    <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-900">
                      Highlight Kegiatan
                    </h3>
                    <ul className="mt-3 space-y-2">
                      {selectedProgram.highlights.map((h) => (
                        <li key={h} className="flex items-start gap-2 text-sm text-slate-600">
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-violet-600" />
                          <span>{h}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {selectedProgram.registrationOpen && (
                    <div className="mt-7 border-t border-violet-200/50 pt-6">
                      {registeredIds.includes(selectedProgram.id) ? (
                        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/90 p-4 text-sm text-emerald-800">
                          <p className="font-semibold">
                            Pendaftaran awal berhasil dicatat!
                          </p>
                          <p className="mt-1 text-xs text-emerald-700">
                            Panitia Bidang {selectedProgram.bidang} akan mengirimkan informasi
                            teknis dan jadwal lengkap melalui email kampus kamu.
                          </p>
                        </div>
                      ) : (
                        <form onSubmit={handleRegister} className="space-y-3">
                          <h3 className="text-sm font-bold text-slate-900">
                            Formulir Registrasi Peserta
                          </h3>
                          {regError && (
                            <p className="rounded-xl border border-rose-200 bg-rose-50/90 px-3 py-2 text-xs font-medium text-rose-700">
                              {regError}
                            </p>
                          )}
                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <input
                              type="text"
                              required
                              value={regName}
                              onChange={(e) => setRegName(e.target.value)}
                              placeholder="Nama Lengkap"
                              className="macos-input rounded-xl px-3.5 py-2.5 text-sm"
                            />
                            <input
                              type="text"
                              value={regNim}
                              onChange={(e) => setRegNim(e.target.value)}
                              placeholder="NPM / Instansi (Opsional)"
                              className="macos-input rounded-xl px-3.5 py-2.5 text-sm"
                            />
                          </div>
                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <input
                              type="email"
                              required
                              value={regEmail}
                              onChange={(e) => setRegEmail(e.target.value)}
                              placeholder="Email Aktif"
                              className="macos-input rounded-xl px-3.5 py-2.5 text-sm"
                            />
                            <input
                              type="text"
                              value={regPhone}
                              onChange={(e) => setRegPhone(e.target.value)}
                              placeholder="No. WhatsApp (Opsional)"
                              className="macos-input rounded-xl px-3.5 py-2.5 text-sm"
                            />
                          </div>
                          <button
                            type="submit"
                            disabled={regBusy}
                            className="btn-purple-glass w-full rounded-full px-4 py-2.5 text-sm font-semibold disabled:opacity-60"
                          >
                            {regBusy ? "Menyimpan Pendaftaran..." : "Kirim Pendaftaran"}
                          </button>
                        </form>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
