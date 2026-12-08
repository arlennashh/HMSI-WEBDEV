"use client";

import React, { useEffect, useState } from "react";
import {
  Send,
  ShieldCheck,
  EyeOff,
  CheckCircle2,
  Clock,
  Sparkles,
  Loader2,
  Search,
  Ticket,
  X,
} from "lucide-react";
import {
  initialPublicAspirations,
  type AspirationCategory,
  type PublicAspiration,
} from "@/data/aspirations";
import { useMacDialog } from "@/components/MacDialogProvider";
import { CopyButton } from "@/components/CopyButton";

const MY_TICKETS_KEY = "hmsi_my_aspiration_tickets";

const categories: AspirationCategory[] = [
  "Akademik",
  "Fasilitas Kampus",
  "Internal HMSI",
  "Kemahasiswaan & Sosial",
  "Lainnya",
];

interface AspirationClientProps {
  initialAspirations?: PublicAspiration[];
}

export function AspirationClient({ initialAspirations }: AspirationClientProps) {
  const { notify } = useMacDialog();
  const [aspirations, setAspirations] = useState<PublicAspiration[]>(
    initialAspirations ?? initialPublicAspirations
  );
  const [category, setCategory] = useState<AspirationCategory>("Akademik");
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [anonymous, setAnonymous] = useState(true);
  const [name, setName] = useState("");
  const [batch, setBatch] = useState("SI '25");
  const [publishPublic, setPublishPublic] = useState(true);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<{ ticketCode: string; title: string } | null>(
    null
  );
  const [myTickets, setMyTickets] = useState<string[]>([]);

  // Ticket Status Tracker State
  const [ticketInput, setTicketInput] = useState("");
  const [tracking, setTracking] = useState(false);
  const [trackedResult, setTrackedResult] = useState<PublicAspiration | null>(null);
  const [trackError, setTrackError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = JSON.parse(window.localStorage.getItem(MY_TICKETS_KEY) || "[]");
      if (Array.isArray(saved)) {
        setMyTickets(saved.filter((x): x is string => typeof x === "string").slice(0, 5));
      }
    } catch {
      // ignore
    }
  }, []);

  const lookupTicket = async (rawCode: string) => {
    const code = rawCode.trim().toUpperCase();
    if (!code) return;
    setTicketInput(code);
    setTracking(true);
    setTrackError(null);
    setTrackedResult(null);
    try {
      const res = await fetch(`/api/aspirasi?ticket=${encodeURIComponent(code)}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Kode tiket tidak ditemukan.");
      setTrackedResult(json.aspiration as PublicAspiration);
    } catch (err) {
      setTrackError(
        err instanceof Error ? err.message : "Kode tiket tidak ditemukan."
      );
    } finally {
      setTracking(false);
    }
  };

  const handleTrackTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    await lookupTicket(ticketInput);
  };

  useEffect(() => {
    if (initialAspirations) return;
    fetch("/api/aspirasi", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (Array.isArray(json?.aspirations)) {
          setAspirations(json.aspirations);
        }
      })
      .catch(() => {});
  }, [initialAspirations]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setReceipt(null);

    if (!title.trim() || !message.trim()) {
      setError("Mohon lengkapi judul dan detail aspirasi terlebih dahulu.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/aspirasi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          title,
          message,
          anonymous,
          name,
          batch,
          publishPublic,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Gagal mengirim aspirasi.");
      }

      const newRecord = json.data as PublicAspiration;
      if (newRecord.isVisible) {
        setAspirations((prev) => [newRecord, ...prev]);
      }

      setReceipt({ ticketCode: newRecord.ticketCode, title: newRecord.title });
      setMyTickets((prev) => {
        const next = [
          newRecord.ticketCode,
          ...prev.filter((c) => c !== newRecord.ticketCode),
        ].slice(0, 5);
        try {
          window.localStorage.setItem(MY_TICKETS_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
      notify({
        title: "Aspirasi Terkirim",
        message: `Kode tiket ${newRecord.ticketCode} berhasil dicatat.`,
        tone: "success",
      });
      setTitle("");
      setMessage("");
      setName("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengirim aspirasi.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      {/* Left: Liquid Glass Submission Form */}
      <div className="lg:col-span-6">
        <div className="liquid-glass-strong rounded-3xl p-6 sm:p-8">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-purple-800 text-white shadow-md shadow-violet-700/25">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Kirim Aspirasi Mahasiswa
              </h2>
              <p className="text-xs text-slate-500">
                Dikelola secara rahasia &amp; objektif oleh Pengurus HMSI USB YPKP Bandung
              </p>
            </div>
          </div>

          {receipt && (
            <div
              data-allow-copy="true"
              className="mt-6 rounded-2xl border border-emerald-200/80 bg-emerald-50/95 p-4 text-emerald-900"
            >
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold">Aspirasi berhasil dikirim!</p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-emerald-800">
                    <span>Kode tiket kamu:</span>
                    <span className="rounded-full border border-emerald-200 bg-white px-2.5 py-0.5 font-mono font-bold text-emerald-900">
                      {receipt.ticketCode}
                    </span>
                    <CopyButton value={receipt.ticketCode} label="Salin Kode" />
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-emerald-800">
                    Simpan atau salin kode tiket di atas untuk memantau tanggapan pengurus HMSI.
                  </p>
                </div>
              </div>
            </div>
          )}

          {error && (
            <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50/90 px-4 py-3 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div>
              <label
                htmlFor="asp-category"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-700"
              >
                Kategori Aspirasi
              </label>
              <select
                id="asp-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as AspirationCategory)}
                className="macos-input mt-2 w-full rounded-xl px-3.5 py-2.5 text-sm text-slate-800"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="asp-title"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-700"
              >
                Judul Singkat
              </label>
              <input
                id="asp-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Usulan penambahan jadwal workshop Basis Data"
                className="macos-input mt-2 w-full rounded-xl px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400"
              />
            </div>

            <div>
              <label
                htmlFor="asp-message"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-700"
              >
                Uraian Aspirasi / Saran Solusi
              </label>
              <textarea
                id="asp-message"
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Ceritakan konteks, kendala yang dialami, dan harapan atau saran solusi yang diinginkan..."
                className="macos-input mt-2 w-full rounded-xl px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400"
              />
            </div>

            {/* macOS Toggle Card */}
            <div className="liquid-glass-subtle rounded-2xl p-4">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-2.5">
                  <EyeOff className="h-4 w-4 shrink-0 text-violet-700" />
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      Mode Anonim
                    </p>
                    <p className="text-xs text-slate-500">
                      Identitas pengirim tidak akan ditampilkan maupun disimpan.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={anonymous}
                  onClick={() => setAnonymous((prev) => !prev)}
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                    anonymous
                      ? "bg-gradient-to-r from-violet-600 to-purple-700"
                      : "bg-slate-300"
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${
                      anonymous ? "translate-x-6" : "translate-x-1"
                    }`}
                  />
                </button>
              </div>

              {!anonymous && (
                <div className="mt-4 grid grid-cols-1 gap-3 border-t border-violet-200/50 pt-4 sm:grid-cols-2">
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Nama Lengkap"
                    className="macos-input rounded-xl px-3.5 py-2 text-sm"
                  />
                  <input
                    type="text"
                    value={batch}
                    onChange={(e) => setBatch(e.target.value)}
                    placeholder="Angkatan (mis. SI '25)"
                    className="macos-input rounded-xl px-3.5 py-2 text-sm"
                  />
                </div>
              )}
            </div>

            <label className="flex cursor-pointer items-start gap-2.5 text-xs text-slate-600">
              <input
                type="checkbox"
                checked={publishPublic}
                onChange={(e) => setPublishPublic(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-violet-300 text-violet-700 focus:ring-violet-600"
              />
              <span>
                Tampilkan di papan <strong>Transparansi Aspirasi Publik</strong> di samping agar
                mahasiswa lain dapat memantau tindak lanjutnya.
              </span>
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="btn-purple-glass inline-flex w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Mengirim Aspirasi...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  Kirim Aspirasi Sekarang
                </>
              )}
            </button>
          </form>
        </div>
      </div>

      {/* Right: Ticket Tracker + Public Transparency Board */}
      <div className="lg:col-span-6 space-y-5">
        {/* Lacak Status Tiket Aspirasi */}
        <div className="liquid-glass-strong rounded-3xl p-5" data-allow-copy="true">
          <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-violet-700">
            <Ticket className="h-4 w-4" />
            Lacak Status Tiket Aspirasi
          </div>
          <p className="mt-1 text-xs text-slate-600">
            Masukkan kode tiket (mis. <code className="font-mono font-semibold text-violet-700">ASP-2026-012</code>) untuk memantau progres dan tanggapan pengurus, termasuk untuk aspirasi privat.
          </p>
          <form onSubmit={handleTrackTicket} className="mt-3 flex gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-violet-500" />
              <input
                type="text"
                value={ticketInput}
                onChange={(e) => setTicketInput(e.target.value)}
                placeholder="Masukkan kode tiket ASP-2026-xxx..."
                className="macos-input w-full rounded-full py-2.5 pl-9 pr-4 font-mono text-xs uppercase text-slate-900 placeholder:normal-case placeholder:text-slate-400"
              />
            </div>
            <button
              type="submit"
              disabled={tracking}
              className="btn-purple-glass inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold disabled:opacity-60"
            >
              {tracking ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Lacak"}
            </button>
          </form>

          {myTickets.length > 0 && (
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-medium text-slate-500">Tiket saya:</span>
              {myTickets.map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => lookupTicket(code)}
                  className="rounded-full border border-violet-200/80 bg-white/80 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-violet-800 hover:bg-violet-50 transition-colors"
                >
                  {code}
                </button>
              ))}
            </div>
          )}

          {trackError && (
            <p className="mt-3 rounded-xl border border-rose-200 bg-rose-50/90 px-3.5 py-2 text-xs font-medium text-rose-700">
              {trackError}
            </p>
          )}

          {trackedResult && (
            <div className="mt-4 rounded-2xl liquid-glass-tinted p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-mono text-xs font-bold text-violet-800">
                    {trackedResult.ticketCode}
                  </span>
                  <CopyButton value={trackedResult.ticketCode} label="Salin" />
                  <span
                    className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${
                      trackedResult.status === "Selesai"
                        ? "bg-emerald-100 text-emerald-800"
                        : trackedResult.status === "Diproses"
                        ? "bg-amber-100 text-amber-800"
                        : "bg-violet-100 text-violet-800"
                    }`}
                  >
                    {trackedResult.status}
                  </span>
                  {!trackedResult.isVisible && (
                    <span className="rounded-full bg-slate-200 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-700">
                      Privat
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setTrackedResult(null)}
                  aria-label="Tutup hasil lacak"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:bg-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="text-sm font-bold text-slate-900">{trackedResult.title}</p>
              <p className="text-xs leading-relaxed text-slate-700">
                <span className="font-mono font-semibold text-violet-800">Tanggapan HMSI: </span>
                {trackedResult.response}
              </p>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-violet-700">
              <Sparkles className="h-3.5 w-3.5" />
              Transparansi Tindak Lanjut
            </span>
            <h2 className="mt-1 text-xl font-bold text-slate-900">
              Papan Status Aspirasi Publik
            </h2>
          </div>
          <span className="liquid-glass-subtle rounded-full px-3.5 py-1 font-mono text-xs font-semibold text-violet-800">
            {aspirations.length} Entri
          </span>
        </div>

        <div className="mt-5 space-y-4">
          {aspirations.map((item) => (
            <article
              key={item.id}
              className="liquid-glass liquid-hover rounded-3xl p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2" data-allow-copy="true">
                  <span className="font-mono text-xs font-bold text-violet-700">
                    {item.ticketCode}
                  </span>
                  <span className="rounded-full bg-white/80 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 border border-white">
                    {item.category}
                  </span>
                </div>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold ${
                    item.status === "Selesai"
                      ? "bg-emerald-100/90 text-emerald-800"
                      : item.status === "Diproses"
                      ? "bg-amber-100/90 text-amber-800"
                      : "bg-violet-100/90 text-violet-800"
                  }`}
                >
                  {item.status === "Selesai" ? (
                    <CheckCircle2 className="h-3 w-3" />
                  ) : (
                    <Clock className="h-3 w-3" />
                  )}
                  {item.status}
                </span>
              </div>

              <h3 className="mt-3 text-base font-bold text-slate-900">
                {item.title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                {item.summary}
              </p>

              <div className="mt-4 rounded-2xl liquid-glass-tinted p-3.5 text-xs leading-relaxed text-slate-700">
                <span className="font-mono font-semibold text-violet-800">
                  Tanggapan Pengurus HMSI:{" "}
                </span>
                {item.response}
              </div>

              <div className="mt-3 flex items-center justify-between text-[11px] text-slate-500">
                <span>Pengirim: {item.senderLabel}</span>
                <span>{item.date}</span>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
