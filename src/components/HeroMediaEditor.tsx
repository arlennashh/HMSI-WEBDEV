"use client";

import React, { useState } from "react";
import {
  Film,
  Image as ImageIcon,
  Youtube,
  Upload,
  Loader2,
  Save,
  RotateCcw,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import {
  DEFAULT_HERO_MEDIA,
  extractYouTubeId,
  type HeroMediaConfig,
  type HeroMediaType,
} from "@/data/heroMedia";
import { HeroMediaShowcase } from "@/components/HeroMediaShowcase";
import { MacWindowHeader } from "@/components/MacWindowHeader";
import { useMacDialog } from "@/components/MacDialogProvider";

interface HeroMediaEditorProps {
  initialHeroMedia: HeroMediaConfig;
  onNotice: (type: "ok" | "err", text: string) => void;
}

export function HeroMediaEditor({
  initialHeroMedia,
  onNotice,
}: HeroMediaEditorProps) {
  const { confirmAction } = useMacDialog();
  const [form, setForm] = useState<HeroMediaConfig>(() => ({
    ...DEFAULT_HERO_MEDIA,
    ...initialHeroMedia,
  }));
  const [saving, setSaving] = useState(false);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [uploadingPoster, setUploadingPoster] = useState(false);

  const ytValid =
    form.mediaType !== "youtube" || Boolean(extractYouTubeId(form.url));

  const handleFileUpload = async (
    file: File,
    target: "media" | "poster"
  ) => {
    if (target === "media") setUploadingMedia(true);
    else setUploadingPoster(true);

    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", "hero");
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Gagal mengunggah file media.");
      }

      if (target === "media") {
        const detectedType: HeroMediaType =
          json.mediaType === "video" ? "video" : "image";
        setForm((prev) => ({
          ...prev,
          mediaType: detectedType,
          url: json.url,
        }));
        onNotice(
          "ok",
          detectedType === "video"
            ? "Video beranda berhasil diunggah! Klik Simpan Perubahan untuk menayangkan."
            : "Foto beranda berhasil diunggah! Klik Simpan Perubahan untuk menayangkan."
        );
      } else {
        setForm((prev) => ({ ...prev, posterUrl: json.url }));
        onNotice("ok", "Thumbnail/poster video berhasil diunggah!");
      }
    } catch (err) {
      onNotice(
        "err",
        err instanceof Error ? err.message : "Gagal mengunggah media."
      );
    } finally {
      setUploadingMedia(false);
      setUploadingPoster(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ytValid) {
      onNotice("err", "Link YouTube tidak valid. Periksa kembali URL YouTube.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/cms/hero", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Gagal menyimpan media beranda.");
      }
      setForm(json.heroMedia);
      onNotice("ok", "Foto/Video halaman utama berhasil diperbarui!");
    } catch (err) {
      onNotice(
        "err",
        err instanceof Error ? err.message : "Gagal menyimpan perubahan."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    const ok = await confirmAction({
      title: "Kembalikan Media Beranda ke Default?",
      message:
        "Foto, video, dan teks overlay halaman utama akan dikembalikan ke tampilan awal HMSI.",
      confirmLabel: "Ya, Reset Default",
      cancelLabel: "Batal",
      tone: "warning",
    });
    if (!ok) return;

    setSaving(true);
    try {
      const res = await fetch("/api/cms/hero", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reset: true }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal mereset media beranda.");
      setForm(json.heroMedia);
      onNotice("ok", "Media halaman utama dikembalikan ke pengaturan default.");
    } catch (err) {
      onNotice(
        "err",
        err instanceof Error ? err.message : "Gagal mereset media beranda."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {/* Live Preview Window */}
      <div className="liquid-glass-strong overflow-hidden rounded-3xl">
        <MacWindowHeader
          title="Pratinjau Langsung — Main Page Hero"
          rightSlot={
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-violet-700 hover:underline"
            >
              Lihat Beranda
              <ExternalLink className="h-3 w-3" />
            </a>
          }
        />
        <div className="p-3 sm:p-4">
          <HeroMediaShowcase media={form} previewMode />
        </div>
      </div>

      {/* Media Type Selector */}
      <div className="liquid-glass rounded-2xl p-5 space-y-5">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-violet-700">
            1. Jenis Media Utama
          </p>
          <p className="mt-0.5 text-xs text-slate-600">
            Pilih apakah halaman utama menampilkan Foto, Video (MP4/WebM), atau Embed YouTube.
          </p>
          <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {[
              {
                type: "image" as const,
                label: "Foto / Gambar",
                desc: "JPG, PNG, WEBP, GIF",
                icon: <ImageIcon className="h-4 w-4" />,
              },
              {
                type: "video" as const,
                label: "Video Langsung",
                desc: "Upload MP4/WebM atau URL",
                icon: <Film className="h-4 w-4" />,
              },
              {
                type: "youtube" as const,
                label: "Link YouTube",
                desc: "Ringan & hemat bandwidth",
                icon: <Youtube className="h-4 w-4" />,
              },
            ].map((opt) => {
              const active = form.mediaType === opt.type;
              return (
                <button
                  key={opt.type}
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({ ...prev, mediaType: opt.type }))
                  }
                  className={`flex items-start gap-3 rounded-2xl border p-3.5 text-left transition ${
                    active
                      ? "border-violet-500 bg-violet-50/80 text-violet-950 shadow-sm"
                      : "border-white/70 bg-white/60 text-slate-700 hover:bg-white/90"
                  }`}
                >
                  <div
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                      active
                        ? "bg-violet-600 text-white"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {opt.icon}
                  </div>
                  <div>
                    <p className="text-sm font-bold">{opt.label}</p>
                    <p className="text-[11px] text-slate-500">{opt.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Media Upload & URL Input */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-semibold text-slate-700">
              {form.mediaType === "youtube"
                ? "URL Video YouTube"
                : form.mediaType === "video"
                ? "URL Video atau Upload File MP4/WebM (maks. 25 MB)"
                : "URL Foto atau Upload Gambar (maks. 5 MB)"}
            </label>

            {form.mediaType !== "youtube" && (
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-violet-100 px-3.5 py-1.5 text-xs font-semibold text-violet-800 hover:bg-violet-200 transition">
                {uploadingMedia ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Upload className="h-3.5 w-3.5" />
                )}
                {uploadingMedia
                  ? "Mengunggah..."
                  : form.mediaType === "video"
                  ? "Upload Video"
                  : "Upload Foto"}
                <input
                  type="file"
                  accept={
                    form.mediaType === "video"
                      ? "video/mp4,video/webm,video/quicktime"
                      : "image/jpeg,image/png,image/webp,image/gif"
                  }
                  className="hidden"
                  disabled={uploadingMedia}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleFileUpload(f, "media");
                    e.target.value = "";
                  }}
                />
              </label>
            )}
          </div>

          <input
            type="text"
            value={form.url}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, url: e.target.value }))
            }
            placeholder={
              form.mediaType === "youtube"
                ? "https://youtu.be/... atau https://www.youtube.com/watch?v=..."
                : form.mediaType === "video"
                ? "/uploads/hero-video.mp4 atau https://..."
                : "/images/hero-hmsi.jpg atau https://..."
            }
            className="w-full rounded-xl border border-slate-200 bg-white/85 px-3.5 py-2.5 text-sm text-slate-900 focus:border-violet-500 focus:outline-none"
            required
          />

          {form.mediaType === "youtube" && (
            <p
              className={`flex items-center gap-1.5 text-xs ${
                ytValid ? "text-emerald-700" : "text-rose-600"
              }`}
            >
              {ytValid ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  ID YouTube terdeteksi:{" "}
                  <span className="font-mono font-semibold">
                    {extractYouTubeId(form.url)}
                  </span>
                </>
              ) : (
                <>
                  <AlertCircle className="h-3.5 w-3.5" />
                  Masukkan URL YouTube yang valid (watch?v=, youtu.be/, atau shorts/).
                </>
              )}
            </p>
          )}
        </div>

        {/* Video-specific controls */}
        {form.mediaType !== "image" && (
          <div className="space-y-4 rounded-2xl border border-violet-200/70 bg-violet-50/40 p-4">
            <p className="text-xs font-bold text-violet-900">
              Pengaturan Pemutaran Video
            </p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { key: "autoplay" as const, label: "Autoplay" },
                { key: "muted" as const, label: "Bisukan (Muted)" },
                { key: "loop" as const, label: "Putar Berulang" },
                { key: "controls" as const, label: "Kontrol Player" },
              ].map((sw) => (
                <label
                  key={sw.key}
                  className="flex cursor-pointer items-center gap-2 rounded-xl bg-white/80 px-3 py-2 text-xs font-medium text-slate-800 border border-white"
                >
                  <input
                    type="checkbox"
                    checked={form[sw.key]}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        [sw.key]: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 rounded accent-violet-600"
                  />
                  {sw.label}
                </label>
              ))}
            </div>

            {form.mediaType === "video" && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700">
                    Thumbnail / Poster Video (Opsional)
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-violet-700 border border-violet-200 hover:bg-violet-50">
                    {uploadingPoster ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <Upload className="h-3 w-3" />
                    )}
                    Upload Poster
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      disabled={uploadingPoster}
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleFileUpload(f, "poster");
                        e.target.value = "";
                      }}
                    />
                  </label>
                </div>
                <input
                  type="text"
                  value={form.posterUrl}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, posterUrl: e.target.value }))
                  }
                  placeholder="/images/hero-hmsi.jpg"
                  className="w-full rounded-xl border border-slate-200 bg-white/90 px-3 py-2 text-xs text-slate-800 focus:border-violet-500 focus:outline-none"
                />
              </div>
            )}
          </div>
        )}

        {/* Alt / Description */}
        <div>
          <label className="text-xs font-semibold text-slate-700">
            Teks Deskripsi / Alt Media (Aksesibilitas)
          </label>
          <input
            type="text"
            value={form.alt}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, alt: e.target.value }))
            }
            placeholder="Kolaborasi mahasiswa HMSI USB YPKP Bandung"
            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white/85 px-3.5 py-2 text-sm text-slate-900 focus:border-violet-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Overlay HUD Editor */}
      <div className="liquid-glass rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-violet-700">
              2. Kartu Overlay di Atas Media
            </p>
            <p className="mt-0.5 text-xs text-slate-600">
              Atur label agenda, judul highlight, dan tombol tautan di sudut bawah media utama.
            </p>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-white/80 px-3.5 py-1.5 text-xs font-semibold text-slate-800 border border-slate-200">
            <input
              type="checkbox"
              checked={form.showOverlay}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, showOverlay: e.target.checked }))
              }
              className="h-4 w-4 rounded accent-violet-600"
            />
            Tampilkan Overlay
          </label>
        </div>

        {form.showOverlay && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-slate-700">
                Label Atas (Eyebrow)
              </label>
              <input
                type="text"
                value={form.eyebrow}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, eyebrow: e.target.value }))
                }
                placeholder="Agenda Terdekat · PSDM"
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white/85 px-3.5 py-2 text-sm text-slate-900 focus:border-violet-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">
                Judul Highlight
              </label>
              <input
                type="text"
                value={form.title}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, title: e.target.value }))
                }
                placeholder="Pelatihan & Workshop Kompetensi SI 2026"
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white/85 px-3.5 py-2 text-sm text-slate-900 focus:border-violet-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">
                Teks Tombol (Kosongkan untuk menyembunyikan)
              </label>
              <input
                type="text"
                value={form.ctaLabel}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, ctaLabel: e.target.value }))
                }
                placeholder="Detail"
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white/85 px-3.5 py-2 text-sm text-slate-900 focus:border-violet-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">
                Link Tujuan Tombol
              </label>
              <input
                type="text"
                value={form.ctaHref}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, ctaHref: e.target.value }))
                }
                placeholder="/proker atau https://..."
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white/85 px-3.5 py-2 text-sm text-slate-900 focus:border-violet-500 focus:outline-none"
              />
            </div>
          </div>
        )}
      </div>

      {/* Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={handleReset}
          disabled={saving}
          className="liquid-glass inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-xs font-semibold text-slate-700 hover:text-rose-700 disabled:opacity-60"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset ke Default
        </button>

        <button
          type="submit"
          disabled={saving || uploadingMedia || uploadingPoster || !ytValid}
          className="btn-purple-glass inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-semibold disabled:opacity-60"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          {saving ? "Menyimpan..." : "Simpan Media Beranda"}
        </button>
      </div>
    </form>
  );
}
