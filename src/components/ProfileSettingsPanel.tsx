"use client";

import React, { useState } from "react";
import {
  Camera,
  Save,
  Trash2,
  UserCircle2,
  KeyRound,
  Loader2,
  CheckCircle2,
  Download,
  CreditCard,
} from "lucide-react";
import type { SafePengurus } from "@/lib/db";
import { useMacDialog } from "@/components/MacDialogProvider";

interface ProfileSettingsPanelProps {
  user: SafePengurus;
  onProfileUpdated: (updated: SafePengurus) => void;
  onNotice: (type: "ok" | "err", text: string) => void;
}

export function ProfileSettingsPanel({
  user,
  onProfileUpdated,
  onNotice,
}: ProfileSettingsPanelProps) {
  const { confirmAction } = useMacDialog();
  const [nama, setNama] = useState(user.nama);
  const [email, setEmail] = useState(user.email);
  const [noHp, setNoHp] = useState(user.noHp === "-" ? "" : user.noHp);
  const [angkatan, setAngkatan] = useState(user.angkatan);
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl || "");
  const [bio, setBio] = useState(user.bio || "");
  const [instagram, setInstagram] = useState(user.instagram || "");
  const [linkedin, setLinkedin] = useState(user.linkedin || "");
  const [skills, setSkills] = useState(user.skills || "");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [downloadingCard, setDownloadingCard] = useState(false);

  const initials = nama
    .split(" ")
    .slice(0, 2)
    .map((n) => n[0] || "")
    .join("");

  const handleDownloadEidCard = async () => {
    setDownloadingCard(true);
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 1000;
      canvas.height = 600;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      // Rich Purple Liquid Glass Gradient Card
      const grad = ctx.createLinearGradient(0, 0, 1000, 600);
      grad.addColorStop(0, "#1e103d");
      grad.addColorStop(0.5, "#4c1d95");
      grad.addColorStop(1, "#7c3aed");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1000, 600);

      // Decorative subtle circles
      ctx.fillStyle = "rgba(216, 180, 254, 0.14)";
      ctx.beginPath();
      ctx.arc(880, 90, 220, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(192, 132, 252, 0.12)";
      ctx.beginPath();
      ctx.arc(120, 540, 190, 0, Math.PI * 2);
      ctx.fill();

      // Inner glass border
      ctx.strokeStyle = "rgba(255,255,255,0.28)";
      ctx.lineWidth = 3;
      ctx.strokeRect(24, 24, 952, 552);

      // Load helper
      const loadImg = (src: string) =>
        new Promise<HTMLImageElement | null>((resolve) => {
          const im = new Image();
          im.crossOrigin = "anonymous";
          im.onload = () => resolve(im);
          im.onerror = () => resolve(null);
          im.src = src;
        });

      const logo = await loadImg("/images/logo-hmsi.png");
      if (logo) {
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(96, 94, 42, 0, Math.PI * 2);
        ctx.fill();
        ctx.drawImage(logo, 60, 58, 72, 72);
      }

      // Header text
      ctx.fillStyle = "#ffffff";
      ctx.font = "800 30px sans-serif";
      ctx.fillText("HMSI USB YPKP BANDUNG", 156, 86);
      ctx.fillStyle = "#ddd6fe";
      ctx.font = "600 18px sans-serif";
      ctx.fillText(
        user.role === "calon_pengurus"
          ? "KARTU CALON PENGURUS DIGITAL · PERIODE 2026–2027"
          : "KARTU TANDA PENGURUS DIGITAL · PERIODE 2026–2027",
        156,
        118
      );

      // Divider
      ctx.strokeStyle = "rgba(255,255,255,0.2)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(54, 156);
      ctx.lineTo(946, 156);
      ctx.stroke();

      // Avatar or initials box
      const avX = 64;
      const avY = 196;
      const avSize = 210;
      const avImg = avatarUrl ? await loadImg(avatarUrl) : null;
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(avX, avY, avSize, avSize, 28);
      ctx.clip();
      if (avImg) {
        ctx.drawImage(avImg, avX, avY, avSize, avSize);
      } else {
        ctx.fillStyle = "rgba(255,255,255,0.16)";
        ctx.fillRect(avX, avY, avSize, avSize);
        ctx.fillStyle = "#ffffff";
        ctx.font = "800 72px monospace";
        ctx.textAlign = "center";
        ctx.fillText(initials, avX + avSize / 2, avY + avSize / 2 + 24);
        ctx.textAlign = "left";
      }
      ctx.restore();
      ctx.strokeStyle = "rgba(255,255,255,0.65)";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(avX, avY, avSize, avSize, 28);
      ctx.stroke();

      // Identity Details
      ctx.fillStyle = "#e9d5ff";
      ctx.font = "700 18px monospace";
      ctx.fillText(
        user.role === "calon_pengurus"
          ? "CALON PENGURUS (MABA) · KADERISASI"
          : `BIDANG ${user.bidang} · ${user.role.toUpperCase()}`,
        306,
        224
      );

      ctx.fillStyle = "#ffffff";
      ctx.font = "800 38px sans-serif";
      ctx.fillText(nama.slice(0, 30), 306, 274);

      ctx.fillStyle = "#ddd6fe";
      ctx.font = "600 22px sans-serif";
      ctx.fillText(user.jabatan.slice(0, 46), 306, 314);

      ctx.fillStyle = "rgba(255,255,255,0.14)";
      ctx.beginPath();
      ctx.roundRect(306, 344, 630, 126, 20);
      ctx.fill();

      ctx.fillStyle = "#c4b5fd";
      ctx.font = "600 16px monospace";
      ctx.fillText("NPM", 332, 378);
      ctx.fillText("NPP", 530, 378);
      ctx.fillText("ANGKATAN", 760, 378);

      ctx.fillStyle = "#ffffff";
      ctx.font = "700 22px monospace";
      ctx.fillText(user.npm || "-", 332, 412);
      ctx.fillText(user.npp || "-", 530, 412);
      ctx.fillText(angkatan || "-", 760, 412);

      ctx.fillStyle = "#ddd6fe";
      ctx.font = "500 16px sans-serif";
      ctx.fillText(`Sub Bidang: ${user.subBidang}`, 332, 450);

      // Footer
      ctx.fillStyle = "#e9d5ff";
      ctx.font = "500 15px monospace";
      ctx.fillText("SK No. 007/WALMA/SKep/HMSI-USBYPKP/X/2026", 64, 536);
      ctx.textAlign = "right";
      ctx.fillText("Fakultas Teknik · USB YPKP Bandung", 936, 536);

      const url = canvas.toDataURL("image/png");
      const a = document.createElement("a");
      a.href = url;
      a.download = `E-ID-HMSI-${(user.npp || user.npm || "pengurus").replace(/[^a-zA-Z0-9.-]/g, "")}.png`;
      a.click();
      onNotice("ok", "Kartu Tanda Pengurus Digital (PNG) berhasil diunduh!");
    } catch {
      onNotice("err", "Gagal membuat gambar E-ID Card.");
    } finally {
      setDownloadingCard(false);
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", "avatars");
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal mengunggah foto.");
      setAvatarUrl(json.url);
      onNotice("ok", "Foto profil berhasil diunggah! Klik Simpan Profil untuk menerapkan.");
    } catch (err) {
      onNotice("err", err instanceof Error ? err.message : "Gagal unggah foto.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await confirmAction({
      title: "Simpan Perubahan Profil?",
      message: newPassword
        ? "Data profil pribadi beserta kata sandi baru kamu akan diperbarui."
        : "Perubahan foto profil dan informasi pribadi kamu akan disimpan.",
      confirmLabel: "Simpan Profil",
      tone: "purple",
    });
    if (!ok) return;
    setSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nama,
          email,
          noHp: noHp || "-",
          angkatan,
          avatarUrl,
          bio,
          instagram,
          linkedin,
          skills,
          currentPassword: newPassword ? currentPassword : undefined,
          newPassword: newPassword || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal menyimpan profil.");

      onProfileUpdated(json.user as SafePengurus);
      setCurrentPassword("");
      setNewPassword("");
      onNotice("ok", "Informasi profil pribadi berhasil diperbarui!");
    } catch (err) {
      onNotice("err", err instanceof Error ? err.message : "Gagal menyimpan profil.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Avatar & Identity Preview Card */}
        <div className="liquid-glass rounded-3xl p-6 text-center lg:col-span-4">
          <div className="mx-auto relative h-28 w-28">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={nama}
                className="h-28 w-28 rounded-3xl object-cover shadow-lg ring-2 ring-white"
              />
            ) : (
              <div className="flex h-28 w-28 items-center justify-center rounded-3xl bg-gradient-to-br from-violet-600 to-purple-900 font-mono text-2xl font-bold text-white shadow-lg ring-2 ring-white">
                {initials}
              </div>
            )}
          </div>

          <h3 className="mt-4 text-base font-bold text-slate-900">{nama}</h3>
          <p className="mt-0.5 text-xs font-semibold text-violet-700">{user.jabatan}</p>
          <p className="mt-1 font-mono text-[11px] text-slate-500">
            NPM {user.npm} · NPP {user.npp}
          </p>

          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <label className="btn-purple-glass inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold">
              {uploading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Camera className="h-3.5 w-3.5" />
              )}
              {uploading ? "Mengunggah..." : "Ubah Foto Profil"}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={handleAvatarUpload}
                className="hidden"
              />
            </label>
            {avatarUrl && (
              <button
                type="button"
                onClick={async () => {
                  const ok = await confirmAction({
                    title: "Hapus Foto Profil?",
                    message: "Foto profil kamu akan dikembalikan ke inisial nama setelah disimpan.",
                    confirmLabel: "Hapus Foto",
                    tone: "warning",
                  });
                  if (ok) setAvatarUrl("");
                }}
                className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Hapus
              </button>
            )}
          </div>

          <p className="mt-3 text-[11px] text-slate-500">
            Format JPG, PNG, atau WEBP maksimal 5 MB. Foto akan tampil di Portal dan
            Direktori Pengurus HMSI.
          </p>

          {/* Kartu Tanda Pengurus Digital (E-ID Card HMSI) */}
          <div className="mt-6 border-t border-violet-200/45 pt-5 text-left space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-violet-700">
                <CreditCard className="h-3.5 w-3.5" />
                E-ID Card Pengurus
              </span>
              <span className="font-mono text-[10px] text-slate-500">2026–2027</span>
            </div>

            <div className="liquid-glass-purple rounded-2xl p-4 text-white space-y-3">
              <div className="flex items-center gap-2.5">
                <img
                  src="/images/logo-hmsi.png"
                  alt="HMSI"
                  className="logo-surface h-8 w-8 rounded-full bg-white p-0.5 object-contain shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-[11px] font-extrabold tracking-wide truncate">
                    HMSI USB YPKP BANDUNG
                  </p>
                  <p className="font-mono text-[9px] text-violet-200">
                    KARTU PENGURUS DIGITAL
                  </p>
                </div>
              </div>
              <div className="border-t border-white/20 pt-2.5">
                <p className="text-xs font-extrabold truncate">{nama}</p>
                <p className="text-[10px] text-violet-200 truncate">{user.jabatan}</p>
                <div className="mt-2 flex items-center justify-between font-mono text-[10px] text-violet-100">
                  <span>Bidang {user.bidang}</span>
                  <span>NPP {user.npp}</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleDownloadEidCard}
              disabled={downloadingCard}
              className="liquid-glass-subtle inline-flex w-full items-center justify-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-violet-800 hover:bg-white transition-colors"
            >
              {downloadingCard ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Download className="h-3.5 w-3.5" />
              )}
              Unduh E-ID Card (PNG)
            </button>
          </div>
        </div>

        {/* Right Personal Details Form */}
        <div className="space-y-6 lg:col-span-8">
          <div className="liquid-glass rounded-3xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <UserCircle2 className="h-5 w-5 text-violet-700" />
              <h2 className="text-base font-bold text-slate-900">
                Informasi Pribadi Pengurus
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                  Nama Lengkap
                </label>
                <input
                  type="text"
                  required
                  value={nama}
                  onChange={(e) => setNama(e.target.value)}
                  className="macos-input mt-1.5 w-full rounded-xl px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                  Email Pribadi (Opsional — bisa untuk Login)
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Contoh: nama@gmail.com"
                  className="macos-input mt-1.5 w-full rounded-xl px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                  No. WhatsApp / HP
                </label>
                <input
                  type="text"
                  value={noHp}
                  onChange={(e) => setNoHp(e.target.value)}
                  placeholder="08xx-xxxx-xxxx"
                  className="macos-input mt-1.5 w-full rounded-xl px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                  Angkatan
                </label>
                <input
                  type="text"
                  value={angkatan}
                  onChange={(e) => setAngkatan(e.target.value)}
                  placeholder="2024 / 2025"
                  className="macos-input mt-1.5 w-full rounded-xl px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                  Instagram
                </label>
                <input
                  type="text"
                  value={instagram}
                  onChange={(e) => setInstagram(e.target.value)}
                  placeholder="@username"
                  className="macos-input mt-1.5 w-full rounded-xl px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                  LinkedIn / Portofolio
                </label>
                <input
                  type="text"
                  value={linkedin}
                  onChange={(e) => setLinkedin(e.target.value)}
                  placeholder="linkedin.com/in/username"
                  className="macos-input mt-1.5 w-full rounded-xl px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                Keahlian / Minat (pisahkan dengan koma)
              </label>
              <input
                type="text"
                value={skills}
                onChange={(e) => setSkills(e.target.value)}
                placeholder="Web Development, UI/UX, Public Speaking, Desain Grafis"
                className="macos-input mt-1.5 w-full rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                Bio Singkat
              </label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Ceritakan sedikit tentang peran dan minat kamu di Sistem Informasi..."
                className="macos-input mt-1.5 w-full rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          {/* Password Update Block */}
          <div className="liquid-glass rounded-3xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-violet-700" />
              <h3 className="text-sm font-bold text-slate-900">
                Ganti Kata Sandi Pribadi (Opsional)
              </h3>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Kata sandi saat ini"
                className="macos-input rounded-xl px-3.5 py-2.5 text-sm"
              />
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Kata sandi baru (minimal 6 karakter)"
                className="macos-input rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>
            <p className="flex items-center gap-1.5 text-[11px] text-slate-500">
              <CheckCircle2 className="h-3.5 w-3.5 text-violet-600" />
              Kosongkan kedua kolom di atas jika tidak ingin mengganti kata sandi.
            </p>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="btn-purple-glass inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              {saving ? "Menyimpan..." : "Simpan Perubahan Profil"}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
