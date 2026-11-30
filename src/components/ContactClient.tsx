"use client";

import React, { useState } from "react";
import {
  Mail,
  MapPin,
  Phone,
  Clock,
  Send,
  Handshake,
  MessageCircle,
  CheckCircle2,
  ArrowUpRight,
  Loader2,
} from "lucide-react";
import { siteConfig } from "@/data/site";
import { useMacDialog } from "@/components/MacDialogProvider";

type ContactMode = "general" | "partnership";

export function ContactClient() {
  const { confirmAction, notify } = useMacDialog();
  const [mode, setMode] = useState<ContactMode>("general");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [organization, setOrganization] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sentRef, setSentRef] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await confirmAction({
      title:
        mode === "partnership"
          ? "Ajukan Kerja Sama / MoU?"
          : "Kirim Pesan ke HMSI?",
      message: `Pesan dengan subjek "${subject}" akan diteruskan ke sekretariat & Bidang HUMAS HMSI.`,
      confirmLabel: "Kirim Sekarang",
      tone: "purple",
    });
    if (!ok) return;

    setError(null);
    setSentRef(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/kontak", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: mode,
          name,
          email,
          organization,
          subject,
          message,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal mengirim pesan.");

      setSentRef(json.referenceId);
      notify({
        title: "Pesan Terkirim",
        message: `Nomor referensi ${json.referenceId} berhasil diterima HMSI.`,
        tone: "success",
      });
      setName("");
      setEmail("");
      setOrganization("");
      setSubject("");
      setMessage("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengirim pesan.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      {/* Left: Secretariat & Socials */}
      <div className="space-y-6 lg:col-span-5">
        <div className="liquid-glass-strong rounded-3xl p-6 sm:p-8">
          <span className="font-mono text-xs font-semibold uppercase tracking-wider text-violet-700">
            Informasi Sekretariat
          </span>
          <h2 className="mt-2 text-xl font-bold text-slate-900">
            Terhubung dengan {siteConfig.name}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Tim kesekretariatan, Bidang HUMAS, dan Sub Bidang Informasi MEDINKOM kami siap
            melayani pertanyaan kegiatan, studi banding, nota kesepahaman (MoU), media partner,
            maupun sponsorship.
          </p>

          <ul className="mt-6 space-y-4 text-sm text-slate-700">
            <li className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-purple-800 text-white shadow-xs">
                <MapPin className="h-4 w-4" />
              </div>
              <div>
                <p className="font-mono text-xs text-slate-400">Alamat Sekretariat</p>
                <p className="mt-0.5 font-medium">{siteConfig.address}</p>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-purple-800 text-white shadow-xs">
                <Mail className="h-4 w-4" />
              </div>
              <div>
                <p className="font-mono text-xs text-slate-400">Email Resmi & Humas</p>
                <p className="mt-0.5 font-medium">{siteConfig.email}</p>
                <p className="text-xs font-medium text-violet-700">
                  {siteConfig.partnershipEmail}
                </p>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-purple-800 text-white shadow-xs">
                <Phone className="h-4 w-4" />
              </div>
              <div>
                <p className="font-mono text-xs text-slate-400">Narahubung Humas</p>
                <a
                  href={`https://wa.me/${siteConfig.phone.replace(/^0/, "62").replace(/\D/g, "")}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-0.5 inline-block font-medium text-violet-800 hover:underline"
                >
                  {siteConfig.phone}
                </a>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-purple-800 text-white shadow-xs">
                <Clock className="h-4 w-4" />
              </div>
              <div>
                <p className="font-mono text-xs text-slate-400">Jam Operasional</p>
                <p className="mt-0.5 font-medium">{siteConfig.officeHours}</p>
              </div>
            </li>
          </ul>
        </div>

        {/* Social Links Glass Card */}
        <div className="liquid-glass rounded-3xl p-6">
          <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-900">
            Kanal Media Sosial Resmi
          </h3>
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            {[
              { label: "Instagram", handle: "@hmsi_usbypkp", href: siteConfig.socials.instagram },
              { label: "LinkedIn", handle: "HMSI USB YPKP", href: siteConfig.socials.linkedin },
              { label: "GitHub", handle: "hmsi-usbypkp", href: siteConfig.socials.github },
              { label: "YouTube", handle: "@hmsi_usbypkp", href: siteConfig.socials.youtube },
            ].map((soc) => (
              <a
                key={soc.label}
                href={soc.href}
                target="_blank"
                rel="noopener noreferrer"
                className="group liquid-glass-subtle liquid-hover flex items-center justify-between rounded-2xl px-3.5 py-2.5"
              >
                <div>
                  <p className="text-xs font-bold text-slate-900 group-hover:text-violet-800">
                    {soc.label}
                  </p>
                  <p className="font-mono text-[11px] text-slate-500">{soc.handle}</p>
                </div>
                <ArrowUpRight className="h-3.5 w-3.5 text-slate-400 group-hover:text-violet-700" />
              </a>
            ))}
          </div>
        </div>
      </div>

      {/* Right: Interactive Glass Form */}
      <div className="lg:col-span-7">
        <div className="liquid-glass-strong rounded-3xl p-6 sm:p-8">
          {/* macOS Segmented Mode Tabs */}
          <div className="grid grid-cols-2 gap-1.5 rounded-full macos-segmented p-1">
            <button
              type="button"
              onClick={() => setMode("general")}
              className={`inline-flex items-center justify-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-all sm:text-sm ${
                mode === "general"
                  ? "bg-white text-violet-800 shadow-xs ring-1 ring-violet-200/70"
                  : "text-slate-600 hover:text-violet-800"
              }`}
            >
              <MessageCircle className="h-4 w-4" />
              Pesan Umum
            </button>
            <button
              type="button"
              onClick={() => setMode("partnership")}
              className={`inline-flex items-center justify-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-all sm:text-sm ${
                mode === "partnership"
                  ? "bg-white text-violet-800 shadow-xs ring-1 ring-violet-200/70"
                  : "text-slate-600 hover:text-violet-800"
              }`}
            >
              <Handshake className="h-4 w-4" />
              Media Partner & MoU
            </button>
          </div>

          {sentRef && (
            <div className="mt-6 rounded-2xl border border-emerald-200/80 bg-emerald-50/90 p-4 text-emerald-900">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                <div>
                  <p className="text-sm font-bold">Pesan berhasil terkirim!</p>
                  <p className="mt-1 text-xs text-emerald-800">
                    Nomor referensi:{" "}
                    <span className="rounded-full border border-emerald-200 bg-white px-2.5 py-0.5 font-mono font-bold">
                      {sentRef}
                    </span>
                    . Tim kami akan membalas melalui email dalam 1–2 hari kerja.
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

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
                  Nama Lengkap
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nama kamu"
                  className="macos-input mt-1.5 w-full rounded-xl px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
                  Email Aktif
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="email@domain.com"
                  className="macos-input mt-1.5 w-full rounded-xl px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            {mode === "partnership" && (
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
                  Instansi / Organisasi / Perusahaan
                </label>
                <input
                  type="text"
                  required
                  value={organization}
                  onChange={(e) => setOrganization(e.target.value)}
                  placeholder="Contoh: PT Teknologi Nusantara / Himpunan Mahasiswa ..."
                  className="macos-input mt-1.5 w-full rounded-xl px-3.5 py-2.5 text-sm"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
                Subjek
              </label>
              <input
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder={
                  mode === "partnership"
                    ? "Contoh: Penawaran Media Partner / MoU Kegiatan 2026"
                    : "Contoh: Pertanyaan seputar Kegiatan / Studi Banding"
                }
                className="macos-input mt-1.5 w-full rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
                Pesan / Detail Kerja Sama
              </label>
              <textarea
                rows={5}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={
                  mode === "partnership"
                    ? "Jelaskan bentuk kolaborasi (media partner, sponsorship, MoU, studi banding) dan tautan proposal bila ada..."
                    : "Tulis pesan atau pertanyaan kamu secara jelas..."
                }
                className="macos-input mt-1.5 w-full rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn-purple-glass inline-flex w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Mengirim...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  {mode === "partnership"
                    ? "Ajukan Kerja Sama"
                    : "Kirim Pesan ke HMSI"}
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
