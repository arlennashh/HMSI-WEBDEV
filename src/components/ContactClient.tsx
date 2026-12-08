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
  ExternalLink,
} from "lucide-react";
import { siteConfig } from "@/data/site";
import { useMacDialog } from "@/components/MacDialogProvider";
import { CopyButton } from "@/components/CopyButton";

type ContactMode = "general" | "partnership";
type MailLauncher = "gmail" | "default";

interface PreparedDraft {
  referenceId: string;
  gmailUrl: string;
  mailtoUrl: string;
  waUrl: string;
}

function buildEmailLinks(params: {
  referenceId: string;
  mode: ContactMode;
  name: string;
  email: string;
  organization: string;
  subject: string;
  message: string;
}): PreparedDraft {
  const toEmail =
    params.mode === "partnership"
      ? siteConfig.partnershipEmail || siteConfig.email
      : siteConfig.email;
  const tag =
    params.mode === "partnership" ? "Kerja Sama / MoU" : "Kontak Website";
  const finalSubject = `[HMSI ${tag} #${params.referenceId}] ${params.subject}`;
  const bodyLines = [
    `Kepada Yth. Pengurus & Bidang HUMAS ${siteConfig.fullName} (${siteConfig.shortCampus}),`,
    ``,
    params.message,
    ``,
    `---`,
    `Detail Pengirim (Tercatat di Website HMSI):`,
    `• Nomor Referensi: ${params.referenceId}`,
    `• Kategori: ${
      params.mode === "partnership"
        ? "Media Partner / Sponsorship / MoU"
        : "Pesan Umum"
    }`,
    `• Nama Pengirim: ${params.name}`,
    params.organization && params.organization !== "-"
      ? `• Instansi / Organisasi: ${params.organization}`
      : null,
    `• Email Pengirim: ${params.email}`,
  ]
    .filter((line): line is string => line !== null)
    .join("\n");

  const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
    toEmail
  )}&su=${encodeURIComponent(finalSubject)}&body=${encodeURIComponent(bodyLines)}`;

  const mailtoUrl = `mailto:${toEmail}?subject=${encodeURIComponent(
    finalSubject
  )}&body=${encodeURIComponent(bodyLines)}`;

  const waPhone = siteConfig.phone.replace(/^0/, "62").replace(/\D/g, "");
  const waText = `Halo HUMAS HMSI USB YPKP, saya ${params.name}${
    params.organization ? ` dari ${params.organization}` : ""
  } telah mengisi form ${tag} di website (Ref: ${params.referenceId}) terkait "${
    params.subject
  }".`;
  const waUrl = `https://wa.me/${waPhone}?text=${encodeURIComponent(waText)}`;

  return {
    referenceId: params.referenceId,
    gmailUrl,
    mailtoUrl,
    waUrl,
  };
}

export function ContactClient() {
  const { notify } = useMacDialog();
  const [mode, setMode] = useState<ContactMode>("general");
  const [launcher, setLauncher] = useState<MailLauncher>("gmail");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [organization, setOrganization] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [preparedDraft, setPreparedDraft] = useState<PreparedDraft | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setPreparedDraft(null);
    setSubmitting(true);

    // Pre-open tab synchronously when using Gmail Web so browser popup blocker never blocks it
    const gmailPopup =
      launcher === "gmail" && typeof window !== "undefined"
        ? window.open("about:blank", "_blank")
        : null;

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
      if (!res.ok) {
        if (gmailPopup) gmailPopup.close();
        throw new Error(json.error || "Gagal memproses pesan.");
      }

      const draft = buildEmailLinks({
        referenceId: json.referenceId,
        mode,
        name: name.trim(),
        email: email.trim(),
        organization: organization.trim(),
        subject: subject.trim(),
        message: message.trim(),
      });

      setPreparedDraft(draft);

      if (launcher === "gmail") {
        if (gmailPopup) {
          gmailPopup.location.href = draft.gmailUrl;
        } else {
          window.open(draft.gmailUrl, "_blank", "noopener,noreferrer");
        }
      } else {
        window.location.href = draft.mailtoUrl;
      }

      notify({
        title: "Draf Email Siap Dikirim",
        message: `Ref ${draft.referenceId} tercatat di HMSI. Silakan klik Send pada jendela email kamu agar terkirim langsung ke ${siteConfig.email}.`,
        tone: "success",
      });

      setName("");
      setEmail("");
      setOrganization("");
      setSubject("");
      setMessage("");
    } catch (err) {
      if (gmailPopup) gmailPopup.close();
      setError(err instanceof Error ? err.message : "Gagal memproses pesan.");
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

          <ul className="mt-6 space-y-4 text-sm text-slate-700" data-allow-copy="true">
            <li className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-purple-800 text-white shadow-xs">
                <MapPin className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-mono text-xs text-slate-500">Alamat Sekretariat</p>
                <p className="mt-0.5 font-medium">{siteConfig.address}</p>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-purple-800 text-white shadow-xs">
                <Mail className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-mono text-xs text-slate-500">Email Resmi &amp; Humas</p>
                <div className="mt-0.5 flex flex-wrap items-center gap-2">
                  <a
                    href={`mailto:${siteConfig.email}`}
                    className="font-semibold text-violet-800 hover:underline break-all"
                  >
                    {siteConfig.email}
                  </a>
                  <CopyButton value={siteConfig.email} label="Salin" />
                </div>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-purple-800 text-white shadow-xs">
                <Phone className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-mono text-xs text-slate-500">Narahubung WhatsApp Humas</p>
                <div className="mt-0.5 flex flex-wrap items-center gap-2">
                  <a
                    href={`https://wa.me/${siteConfig.phone.replace(/^0/, "62").replace(/\D/g, "")}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-violet-800 hover:underline"
                  >
                    {siteConfig.phone}
                  </a>
                  <CopyButton value={siteConfig.phone} label="Salin" />
                </div>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-purple-800 text-white shadow-xs">
                <Clock className="h-4 w-4" />
              </div>
              <div>
                <p className="font-mono text-xs text-slate-500">Jam Operasional</p>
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

      {/* Right: Interactive Glass Form (Cara B: Direct Sender Email + Portal Backup) */}
      <div className="lg:col-span-7">
        <div className="liquid-glass-strong rounded-3xl p-6 sm:p-8">
          <div className="grid grid-cols-2 gap-1.5 rounded-full macos-segmented p-1">
            <button
              type="button"
              onClick={() => setMode("general")}
              className={`inline-flex min-h-[40px] items-center justify-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-all sm:text-sm ${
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
              className={`inline-flex min-h-[40px] items-center justify-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-all sm:text-sm ${
                mode === "partnership"
                  ? "bg-white text-violet-800 shadow-xs ring-1 ring-violet-200/70"
                  : "text-slate-600 hover:text-violet-800"
              }`}
            >
              <Handshake className="h-4 w-4" />
              Media Partner &amp; MoU
            </button>
          </div>

          {preparedDraft && (
            <div
              data-allow-copy="true"
              className="mt-6 rounded-2xl border border-emerald-200/80 bg-emerald-50/95 p-4 text-emerald-900 space-y-3"
            >
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold">
                    Pesan tercatat &amp; draf email siap dikirim dari akun email kamu!
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-emerald-800">
                    <span>Nomor referensi:</span>
                    <span className="rounded-full border border-emerald-200 bg-white px-2.5 py-0.5 font-mono font-bold text-emerald-900">
                      {preparedDraft.referenceId}
                    </span>
                    <CopyButton value={preparedDraft.referenceId} label="Salin Ref" />
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-emerald-800">
                    Pastikan kamu menekan tombol <strong>Send / Kirim</strong> di jendela email yang
                    terbuka agar surat langsung masuk ke <strong>{siteConfig.email}</strong> dari
                    alamat email kamu. Jika jendela belum terbuka, klik salah satu tombol di bawah:
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                <a
                  href={preparedDraft.gmailUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-purple-glass inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold"
                >
                  <Mail className="h-3.5 w-3.5" />
                  Buka di Gmail Web
                  <ExternalLink className="h-3 w-3" />
                </a>
                <a
                  href={preparedDraft.mailtoUrl}
                  className="liquid-glass-subtle inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold text-violet-900"
                >
                  <Send className="h-3.5 w-3.5 text-violet-600" />
                  Buka Aplikasi Email
                </a>
                <a
                  href={preparedDraft.waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="liquid-glass-subtle inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold text-emerald-800"
                >
                  <Phone className="h-3.5 w-3.5 text-emerald-600" />
                  Konfirmasi via WA HUMAS
                </a>
              </div>
            </div>
          )}

          {error && (
            <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50/95 px-4 py-3 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="contact-name"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-700"
                >
                  Nama Lengkap
                </label>
                <input
                  id="contact-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nama lengkap kamu"
                  className="macos-input mt-1.5 w-full rounded-xl px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label
                  htmlFor="contact-email"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-700"
                >
                  Email Aktif Pengirim
                </label>
                <input
                  id="contact-email"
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
                <label
                  htmlFor="contact-org"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-700"
                >
                  Instansi / Organisasi / Perusahaan
                </label>
                <input
                  id="contact-org"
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
              <label
                htmlFor="contact-subject"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-700"
              >
                Subjek
              </label>
              <input
                id="contact-subject"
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
              <label
                htmlFor="contact-message"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-700"
              >
                Pesan / Detail Kerja Sama
              </label>
              <textarea
                id="contact-message"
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

            {/* Email Launcher Choice (Cara B) */}
            <div className="liquid-glass-subtle rounded-2xl p-3.5">
              <p className="text-xs font-semibold text-slate-800">
                Metode Pengiriman Email Pengirim:
              </p>
              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setLauncher("gmail")}
                  className={`flex min-h-[40px] items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                    launcher === "gmail"
                      ? "border-violet-500 bg-violet-600/12 text-violet-900"
                      : "border-white/70 bg-white/55 text-slate-600 hover:text-violet-800"
                  }`}
                >
                  <Mail className="h-3.5 w-3.5 text-violet-600" />
                  Kirim via Gmail Web
                </button>
                <button
                  type="button"
                  onClick={() => setLauncher("default")}
                  className={`flex min-h-[40px] items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                    launcher === "default"
                      ? "border-violet-500 bg-violet-600/12 text-violet-900"
                      : "border-white/70 bg-white/55 text-slate-600 hover:text-violet-800"
                  }`}
                >
                  <Send className="h-3.5 w-3.5 text-violet-600" />
                  Aplikasi Email HP / Laptop
                </button>
              </div>
              <p className="mt-2 text-[11px] text-slate-500">
                Pesan akan tercatat di sistem HMSI sekaligus membuka draf email resmi ke{" "}
                <strong className="text-violet-800">{siteConfig.email}</strong> langsung dari akun
                email kamu.
              </p>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn-purple-glass inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Menyiapkan Draf Email...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  {mode === "partnership"
                    ? "Lanjutkan Kirim Pengajuan Kerja Sama"
                    : "Lanjutkan Kirim Pesan ke Email HMSI"}
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
