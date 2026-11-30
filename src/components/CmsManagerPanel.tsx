"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  FileText,
  CalendarDays,
  Image as ImageIcon,
  Plus,
  Pencil,
  Trash2,
  Upload,
  ExternalLink,
  Loader2,
  X,
  MessageSquare,
  Eye,
  EyeOff,
  Save,
  Film,
} from "lucide-react";
import type { NewsArticle, NewsCategory } from "@/data/news";
import type { Program, ProgramStatus } from "@/data/programs";
import type { GalleryCategory, GalleryItem } from "@/data/gallery";
import type { AspirationStatus, PublicAspiration } from "@/data/aspirations";
import { DEFAULT_HERO_MEDIA, type HeroMediaConfig } from "@/data/heroMedia";
import { useMacDialog } from "@/components/MacDialogProvider";
import { LiquidSegmentedControl } from "@/components/LiquidSegmentedControl";
import { HeroMediaEditor } from "@/components/HeroMediaEditor";

interface CmsManagerPanelProps {
  initialNews?: NewsArticle[];
  initialPrograms?: Program[];
  initialGallery?: GalleryItem[];
  initialAspirations?: PublicAspiration[];
  initialHeroMedia?: HeroMediaConfig;
  onNotice: (type: "ok" | "err", text: string) => void;
}

type CmsSection = "hero" | "berita" | "proker" | "galeri" | "aspirasi";

export function CmsManagerPanel({
  initialNews = [],
  initialPrograms = [],
  initialGallery = [],
  initialAspirations = [],
  initialHeroMedia = DEFAULT_HERO_MEDIA,
  onNotice,
}: CmsManagerPanelProps) {
  const { confirmAction } = useMacDialog();
  const [section, setSection] = useState<CmsSection>("hero");
  const [news, setNews] = useState<NewsArticle[]>(() =>
    Array.isArray(initialNews) ? initialNews : []
  );
  const [programs, setPrograms] = useState<Program[]>(() =>
    Array.isArray(initialPrograms) ? initialPrograms : []
  );
  const [gallery, setGallery] = useState<GalleryItem[]>(() =>
    Array.isArray(initialGallery) ? initialGallery : []
  );
  const [aspirations, setAspirations] = useState<PublicAspiration[]>(() =>
    Array.isArray(initialAspirations) ? initialAspirations : []
  );
  const [responseDrafts, setResponseDrafts] = useState<Record<string, string>>({});

  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);

  // Berita Form
  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [showNewsForm, setShowNewsForm] = useState(false);
  const [nTitle, setNTitle] = useState("");
  const [nCategory, setNCategory] = useState<NewsCategory>("Kegiatan");
  const [nAuthor, setNAuthor] = useState("Bidang MEDINKOM");
  const [nDate, setNDate] = useState("");
  const [nImage, setNImage] = useState("/images/hero-hmsi.jpg");
  const [nExcerpt, setNExcerpt] = useState("");
  const [nContent, setNContent] = useState("");
  const [nTags, setNTags] = useState("HMSI, USB YPKP");

  // Proker Form
  const [editingProkerId, setEditingProkerId] = useState<string | null>(null);
  const [showProkerForm, setShowProkerForm] = useState(false);
  const [prTitle, setPrTitle] = useState("");
  const [prBidang, setPrBidang] = useState("PSDM");
  const [prCategory, setPrCategory] = useState("Program Kerja");
  const [prStatus, setPrStatus] = useState<ProgramStatus>("Akan Datang");
  const [prDate, setPrDate] = useState("Periode 2026–2027");
  const [prLocation, setPrLocation] = useState("Kampus USB YPKP Bandung");
  const [prQuota, setPrQuota] = useState("Mahasiswa Sistem Informasi");
  const [prImage, setPrImage] = useState("/images/event-workshop.svg");
  const [prSummary, setPrSummary] = useState("");
  const [prDescription, setPrDescription] = useState("");
  const [prHighlights, setPrHighlights] = useState("");
  const [prRegOpen, setPrRegOpen] = useState(true);

  // Galeri Form
  const [editingGalId, setEditingGalId] = useState<string | null>(null);
  const [showGalForm, setShowGalForm] = useState(false);
  const [gTitle, setGTitle] = useState("");
  const [gCategory, setGCategory] = useState<Exclude<GalleryCategory, "Semua">>(
    "PSDM & Akademik"
  );
  const [gDate, setGDate] = useState("Periode 2026–2027");
  const [gLocation, setGLocation] = useState("USB YPKP Bandung");
  const [gImage, setGImage] = useState("/images/hero-hmsi.jpg");
  const [gCaption, setGCaption] = useState("");
  const [gSpan, setGSpan] = useState<"normal" | "wide">("normal");

  const uploadImage = async (
    file: File,
    folder: "berita" | "proker" | "galeri",
    onSuccess: (url: string) => void
  ) => {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", folder);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal unggah gambar.");
      onSuccess(json.url);
      onNotice("ok", "Gambar berhasil diunggah!");
    } catch (err) {
      onNotice("err", err instanceof Error ? err.message : "Gagal unggah gambar.");
    } finally {
      setUploading(false);
    }
  };

  // --- BERITA HANDLERS ---
  const openCreateNews = () => {
    setEditingSlug(null);
    setNTitle("");
    setNCategory("Kegiatan");
    setNAuthor("Bidang MEDINKOM");
    setNDate("");
    setNImage("/images/hero-hmsi.jpg");
    setNExcerpt("");
    setNContent("");
    setNTags("HMSI, USB YPKP");
    setShowNewsForm(true);
  };

  const openEditNews = (a: NewsArticle) => {
    setEditingSlug(a.slug);
    setNTitle(a.title);
    setNCategory(a.category);
    setNAuthor(a.author);
    setNDate(a.date);
    setNImage(a.image);
    setNExcerpt(a.excerpt);
    setNContent(a.content.join("\n\n"));
    setNTags(a.tags.join(", "));
    setShowNewsForm(true);
  };

  const handleSaveNews = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await confirmAction({
      title: editingSlug ? "Simpan Perubahan Berita?" : "Publikasikan Berita Baru?",
      message: `Postingan "${nTitle}" akan langsung tayang di halaman Beranda dan Berita HMSI.`,
      confirmLabel: editingSlug ? "Simpan" : "Publikasikan",
      tone: "purple",
    });
    if (!ok) return;
    setBusy(true);
    try {
      const method = editingSlug ? "PATCH" : "POST";
      const res = await fetch("/api/cms/berita", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: editingSlug ?? undefined,
          title: nTitle,
          category: nCategory,
          author: nAuthor,
          date: nDate,
          image: nImage,
          excerpt: nExcerpt,
          content: nContent,
          tags: nTags,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      const saved = json.article as NewsArticle;
      if (editingSlug) {
        setNews((prev) => prev.map((n) => (n.slug === saved.slug ? saved : n)));
        onNotice("ok", `Berita "${saved.title}" berhasil diperbarui!`);
      } else {
        setNews((prev) => [saved, ...prev]);
        onNotice("ok", `Berita "${saved.title}" berhasil dipublikasikan!`);
      }
      setShowNewsForm(false);
    } catch (err) {
      onNotice("err", err instanceof Error ? err.message : "Gagal menyimpan berita.");
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteNews = async (slug: string) => {
    const ok = await confirmAction({
      title: "Hapus Postingan Berita?",
      message: "Berita yang dihapus tidak dapat dikembalikan lagi.",
      confirmLabel: "Hapus Berita",
      tone: "danger",
    });
    if (!ok) return;
    try {
      const res = await fetch(`/api/cms/berita?slug=${encodeURIComponent(slug)}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setNews((prev) => prev.filter((n) => n.slug !== slug));
      onNotice("ok", "Berita berhasil dihapus.");
    } catch (err) {
      onNotice("err", err instanceof Error ? err.message : "Gagal menghapus berita.");
    }
  };

  // --- PROKER HANDLERS ---
  const openCreateProker = () => {
    setEditingProkerId(null);
    setPrTitle("");
    setPrBidang("PSDM");
    setPrCategory("Program Kerja");
    setPrStatus("Akan Datang");
    setPrDate("Periode 2026–2027");
    setPrLocation("Kampus USB YPKP Bandung");
    setPrQuota("Mahasiswa Sistem Informasi");
    setPrImage("/images/event-workshop.svg");
    setPrSummary("");
    setPrDescription("");
    setPrHighlights("");
    setPrRegOpen(true);
    setShowProkerForm(true);
  };

  const openEditProker = (p: Program) => {
    setEditingProkerId(p.id);
    setPrTitle(p.title);
    setPrBidang(p.bidang);
    setPrCategory(p.category);
    setPrStatus(p.status);
    setPrDate(p.date);
    setPrLocation(p.location);
    setPrQuota(p.quota);
    setPrImage(p.image);
    setPrSummary(p.summary);
    setPrDescription(p.description);
    setPrHighlights(p.highlights.join("\n"));
    setPrRegOpen(p.registrationOpen);
    setShowProkerForm(true);
  };

  const handleSaveProker = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await confirmAction({
      title: editingProkerId ? "Simpan Perubahan Proker?" : "Tambahkan Program Kerja?",
      message: `Program "${prTitle}" (Bidang ${prBidang}) akan langsung tampil di katalog Proker.`,
      confirmLabel: "Simpan Proker",
      tone: "purple",
    });
    if (!ok) return;
    setBusy(true);
    try {
      const method = editingProkerId ? "PATCH" : "POST";
      const res = await fetch("/api/cms/proker", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingProkerId ?? undefined,
          title: prTitle,
          bidang: prBidang,
          category: prCategory,
          status: prStatus,
          date: prDate,
          location: prLocation,
          quota: prQuota,
          image: prImage,
          summary: prSummary,
          description: prDescription,
          highlights: prHighlights,
          registrationOpen: prRegOpen,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      const saved = json.program as Program;
      if (editingProkerId) {
        setPrograms((prev) => prev.map((p) => (p.id === saved.id ? saved : p)));
        onNotice("ok", `Proker "${saved.title}" berhasil diperbarui!`);
      } else {
        setPrograms((prev) => [saved, ...prev]);
        onNotice("ok", `Proker "${saved.title}" berhasil ditambahkan!`);
      }
      setShowProkerForm(false);
    } catch (err) {
      onNotice("err", err instanceof Error ? err.message : "Gagal menyimpan proker.");
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteProker = async (id: string) => {
    const ok = await confirmAction({
      title: "Hapus Program Kerja?",
      message: "Data program kerja ini akan dihapus dari website secara permanen.",
      confirmLabel: "Hapus Proker",
      tone: "danger",
    });
    if (!ok) return;
    try {
      const res = await fetch(`/api/cms/proker?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setPrograms((prev) => prev.filter((p) => p.id !== id));
      onNotice("ok", "Program kerja berhasil dihapus.");
    } catch (err) {
      onNotice("err", err instanceof Error ? err.message : "Gagal menghapus proker.");
    }
  };

  // --- GALERI HANDLERS ---
  const openCreateGal = () => {
    setEditingGalId(null);
    setGTitle("");
    setGCategory("PSDM & Akademik");
    setGDate("Periode 2026–2027");
    setGLocation("USB YPKP Bandung");
    setGImage("/images/hero-hmsi.jpg");
    setGCaption("");
    setGSpan("normal");
    setShowGalForm(true);
  };

  const openEditGal = (g: GalleryItem) => {
    setEditingGalId(g.id);
    setGTitle(g.title);
    setGCategory(g.category);
    setGDate(g.date);
    setGLocation(g.location);
    setGImage(g.image);
    setGCaption(g.caption);
    setGSpan(g.span === "wide" ? "wide" : "normal");
    setShowGalForm(true);
  };

  const handleSaveGal = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await confirmAction({
      title: editingGalId ? "Simpan Perubahan Galeri?" : "Tambahkan ke Galeri?",
      message: `Dokumentasi "${gTitle}" akan langsung tampil di halaman Galeri HMSI.`,
      confirmLabel: "Simpan Galeri",
      tone: "purple",
    });
    if (!ok) return;
    setBusy(true);
    try {
      const method = editingGalId ? "PATCH" : "POST";
      const res = await fetch("/api/cms/galeri", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingGalId ?? undefined,
          title: gTitle,
          category: gCategory,
          date: gDate,
          location: gLocation,
          image: gImage,
          caption: gCaption,
          span: gSpan,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      const saved = json.item as GalleryItem;
      if (editingGalId) {
        setGallery((prev) => prev.map((g) => (g.id === saved.id ? saved : g)));
        onNotice("ok", `Galeri "${saved.title}" berhasil diperbarui!`);
      } else {
        setGallery((prev) => [saved, ...prev]);
        onNotice("ok", `Foto "${saved.title}" berhasil ditambahkan ke Galeri!`);
      }
      setShowGalForm(false);
    } catch (err) {
      onNotice("err", err instanceof Error ? err.message : "Gagal menyimpan galeri.");
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteGal = async (id: string) => {
    const ok = await confirmAction({
      title: "Hapus Foto dari Galeri?",
      message: "Foto dokumentasi ini akan dihapus dari halaman Galeri HMSI.",
      confirmLabel: "Hapus Foto",
      tone: "danger",
    });
    if (!ok) return;
    try {
      const res = await fetch(`/api/cms/galeri?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setGallery((prev) => prev.filter((g) => g.id !== id));
      onNotice("ok", "Item galeri berhasil dihapus.");
    } catch (err) {
      onNotice("err", err instanceof Error ? err.message : "Gagal menghapus galeri.");
    }
  };

  // --- ASPIRASI MODERATION HANDLERS ---
  const handleToggleAspirationVisibility = async (asp: PublicAspiration) => {
    const nextVisible = !asp.isVisible;
    const ok = await confirmAction({
      title: nextVisible ? "Tampilkan Aspirasi di Publik?" : "Sembunyikan Aspirasi?",
      message: nextVisible
        ? `Aspirasi "${asp.title}" (${asp.ticketCode}) akan ditampilkan di halaman Kotak Aspirasi publik.`
        : `Aspirasi "${asp.title}" (${asp.ticketCode}) akan disembunyikan dari halaman publik (tetap tersimpan di database).`,
      confirmLabel: nextVisible ? "Tampilkan" : "Sembunyikan",
      tone: nextVisible ? "purple" : "warning",
    });
    if (!ok) return;

    try {
      const res = await fetch("/api/aspirasi", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: asp.id, isVisible: nextVisible }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setAspirations((prev) =>
        prev.map((a) => (a.id === asp.id ? (json.aspiration as PublicAspiration) : a))
      );
      onNotice(
        "ok",
        `Aspirasi ${asp.ticketCode} ${nextVisible ? "ditampilkan di publik" : "disembunyikan"}.`
      );
    } catch (err) {
      onNotice("err", err instanceof Error ? err.message : "Gagal memperbarui aspirasi.");
    }
  };

  const handleUpdateAspirationMeta = async (
    asp: PublicAspiration,
    nextStatus: AspirationStatus,
    nextResponse: string
  ) => {
    const ok = await confirmAction({
      title: "Simpan Tanggapan & Status Aspirasi?",
      message: `Perbarui status "${asp.ticketCode}" menjadi ${nextStatus} beserta tanggapan pengurus.`,
      confirmLabel: "Simpan",
      tone: "purple",
    });
    if (!ok) return;

    try {
      const res = await fetch("/api/aspirasi", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: asp.id,
          status: nextStatus,
          response: nextResponse,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setAspirations((prev) =>
        prev.map((a) => (a.id === asp.id ? (json.aspiration as PublicAspiration) : a))
      );
      onNotice("ok", `Tanggapan & status ${asp.ticketCode} berhasil diperbarui!`);
    } catch (err) {
      onNotice("err", err instanceof Error ? err.message : "Gagal memperbarui tanggapan.");
    }
  };

  const handleDeleteAspiration = async (asp: PublicAspiration) => {
    const ok = await confirmAction({
      title: "Hapus Aspirasi Permanen?",
      message: `Aspirasi "${asp.title}" (${asp.ticketCode}) akan dihapus dari database.`,
      confirmLabel: "Hapus Aspirasi",
      tone: "danger",
    });
    if (!ok) return;

    try {
      const res = await fetch(`/api/aspirasi?id=${encodeURIComponent(asp.id)}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setAspirations((prev) => prev.filter((a) => a.id !== asp.id));
      onNotice("ok", `Aspirasi ${asp.ticketCode} dihapus.`);
    } catch (err) {
      onNotice("err", err instanceof Error ? err.message : "Gagal menghapus aspirasi.");
    }
  };

  return (
    <div className="space-y-6">
      {/* Sub-tab Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <LiquidSegmentedControl
          value={section}
          onChange={setSection}
          ariaLabel="Pilih Jenis Konten CMS"
          options={[
            {
              value: "hero",
              label: "Beranda (Foto/Video)",
              icon: <Film className="h-3.5 w-3.5" />,
            },
            {
              value: "berita",
              label: `Berita (${news.length})`,
              icon: <FileText className="h-3.5 w-3.5" />,
            },
            {
              value: "proker",
              label: `Proker (${programs.length})`,
              icon: <CalendarDays className="h-3.5 w-3.5" />,
            },
            {
              value: "galeri",
              label: `Galeri (${gallery.length})`,
              icon: <ImageIcon className="h-3.5 w-3.5" />,
            },
            {
              value: "aspirasi",
              label: `Aspirasi (${aspirations.length})`,
              icon: <MessageSquare className="h-3.5 w-3.5" />,
            },
          ]}
        />

        {section !== "aspirasi" && section !== "hero" && (
          <button
            type="button"
            onClick={() => {
              if (section === "berita") openCreateNews();
              if (section === "proker") openCreateProker();
              if (section === "galeri") openCreateGal();
            }}
            className="btn-purple-glass inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah{" "}
            {section === "berita"
              ? "Berita"
              : section === "proker"
              ? "Proker"
              : "Foto Galeri"}
          </button>
        )}
      </div>

      {/* SECTION: MEDIA BERANDA (HERO FOTO / VIDEO) */}
      {section === "hero" && (
        <HeroMediaEditor
          initialHeroMedia={initialHeroMedia}
          onNotice={onNotice}
        />
      )}

      {/* SECTION: BERITA */}
      {section === "berita" && (
        <div className="space-y-4">
          {showNewsForm && (
            <form
              onSubmit={handleSaveNews}
              className="liquid-glass rounded-3xl p-5 sm:p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">
                  {editingSlug ? "Edit Postingan Berita" : "Tambah Postingan Berita Baru"}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowNewsForm(false)}
                  className="rounded-full p-1 text-slate-500 hover:bg-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  value={nTitle}
                  onChange={(e) => setNTitle(e.target.value)}
                  placeholder="Judul Berita / Artikel"
                  className="macos-input rounded-xl px-3.5 py-2.5 text-xs sm:col-span-2"
                />
                <select
                  value={nCategory}
                  onChange={(e) => setNCategory(e.target.value as NewsCategory)}
                  className="macos-input rounded-xl px-3.5 py-2.5 text-xs font-semibold"
                >
                  <option value="Kegiatan">Kegiatan</option>
                  <option value="Prestasi">Prestasi</option>
                  <option value="Teknologi & SI">Teknologi & SI</option>
                  <option value="Pengumuman">Pengumuman</option>
                </select>
                <input
                  type="text"
                  value={nAuthor}
                  onChange={(e) => setNAuthor(e.target.value)}
                  placeholder="Penulis / Bidang"
                  className="macos-input rounded-xl px-3.5 py-2.5 text-xs"
                />
                <input
                  type="text"
                  value={nDate}
                  onChange={(e) => setNDate(e.target.value)}
                  placeholder="Tanggal (kosong = hari ini)"
                  className="macos-input rounded-xl px-3.5 py-2.5 text-xs"
                />
                <input
                  type="text"
                  value={nTags}
                  onChange={(e) => setNTags(e.target.value)}
                  placeholder="Tags pisahkan koma (mis. PSDM, Workshop)"
                  className="macos-input rounded-xl px-3.5 py-2.5 text-xs"
                />
                <div className="flex gap-2 sm:col-span-2">
                  <input
                    type="text"
                    value={nImage}
                    onChange={(e) => setNImage(e.target.value)}
                    placeholder="URL Gambar / Path"
                    className="macos-input flex-1 rounded-xl px-3.5 py-2.5 text-xs"
                  />
                  <label className="liquid-glass inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-violet-800">
                    {uploading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    Unggah Foto
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) uploadImage(f, "berita", setNImage);
                        e.target.value = "";
                      }}
                      className="hidden"
                    />
                  </label>
                </div>
                <textarea
                  rows={2}
                  required
                  value={nExcerpt}
                  onChange={(e) => setNExcerpt(e.target.value)}
                  placeholder="Ringkasan singkat berita (tampil di kartu)"
                  className="macos-input rounded-xl px-3.5 py-2.5 text-xs sm:col-span-2"
                />
                <textarea
                  rows={5}
                  required
                  value={nContent}
                  onChange={(e) => setNContent(e.target.value)}
                  placeholder="Isi artikel lengkap (pisahkan paragraf dengan baris kosong)"
                  className="macos-input rounded-xl px-3.5 py-2.5 text-xs sm:col-span-2"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowNewsForm(false)}
                  className="liquid-glass-subtle rounded-full px-4 py-2 text-xs font-semibold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="btn-purple-glass rounded-full px-5 py-2 text-xs font-semibold"
                >
                  {busy ? "Menyimpan..." : editingSlug ? "Simpan Perubahan" : "Publikasikan"}
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {news.map((a) => (
              <div
                key={a.slug}
                className="liquid-glass-subtle flex items-start justify-between gap-3 rounded-2xl p-4"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <img
                    src={a.image}
                    alt={a.title}
                    className="h-14 w-20 shrink-0 rounded-xl object-cover bg-violet-100"
                  />
                  <div className="min-w-0">
                    <span className="rounded-full bg-violet-600/12 px-2 py-0.5 font-mono text-[10px] font-semibold text-violet-800">
                      {a.category}
                    </span>
                    <p className="mt-1 text-sm font-bold text-slate-900 line-clamp-2">
                      {a.title}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      {a.date} · {a.author}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 gap-1">
                  <Link
                    href={`/berita/${a.slug}`}
                    target="_blank"
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-white hover:text-violet-700"
                    title="Lihat postingan"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => openEditNews(a)}
                    className="rounded-lg p-1.5 text-violet-700 hover:bg-white"
                    title="Edit berita"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteNews(a.slug)}
                    className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                    title="Hapus berita"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SECTION: PROKER */}
      {section === "proker" && (
        <div className="space-y-4">
          {showProkerForm && (
            <form
              onSubmit={handleSaveProker}
              className="liquid-glass rounded-3xl p-5 sm:p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">
                  {editingProkerId ? "Edit Program Kerja" : "Tambah Program Kerja Baru"}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowProkerForm(false)}
                  className="rounded-full p-1 text-slate-500 hover:bg-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <input
                  type="text"
                  required
                  value={prTitle}
                  onChange={(e) => setPrTitle(e.target.value)}
                  placeholder="Nama Program Kerja / Event"
                  className="macos-input rounded-xl px-3.5 py-2.5 text-xs sm:col-span-2"
                />
                <select
                  value={prBidang}
                  onChange={(e) => setPrBidang(e.target.value)}
                  className="macos-input rounded-xl px-3.5 py-2.5 text-xs font-semibold"
                >
                  <option value="PSDM">Bidang PSDM</option>
                  <option value="BKS">Bidang BKS</option>
                  <option value="HUMAS">Bidang HUMAS</option>
                  <option value="BEKRAF">Bidang BEKRAF</option>
                  <option value="MEDINKOM">Bidang MEDINKOM</option>
                </select>
                <select
                  value={prStatus}
                  onChange={(e) => setPrStatus(e.target.value as ProgramStatus)}
                  className="macos-input rounded-xl px-3.5 py-2.5 text-xs font-semibold"
                >
                  <option value="Akan Datang">Akan Datang</option>
                  <option value="Berjalan">Berjalan</option>
                  <option value="Terlaksana">Terlaksana</option>
                </select>
                <input
                  type="text"
                  value={prCategory}
                  onChange={(e) => setPrCategory(e.target.value)}
                  placeholder="Kategori / Sub Bidang"
                  className="macos-input rounded-xl px-3.5 py-2.5 text-xs"
                />
                <input
                  type="text"
                  value={prDate}
                  onChange={(e) => setPrDate(e.target.value)}
                  placeholder="Tanggal / Periode"
                  className="macos-input rounded-xl px-3.5 py-2.5 text-xs"
                />
                <input
                  type="text"
                  value={prLocation}
                  onChange={(e) => setPrLocation(e.target.value)}
                  placeholder="Lokasi"
                  className="macos-input rounded-xl px-3.5 py-2.5 text-xs sm:col-span-2"
                />
                <input
                  type="text"
                  value={prQuota}
                  onChange={(e) => setPrQuota(e.target.value)}
                  placeholder="Kuota / Sasaran Peserta"
                  className="macos-input rounded-xl px-3.5 py-2.5 text-xs"
                />
                <div className="flex gap-2 sm:col-span-2 lg:col-span-3">
                  <input
                    type="text"
                    value={prImage}
                    onChange={(e) => setPrImage(e.target.value)}
                    placeholder="URL Poster / Gambar"
                    className="macos-input flex-1 rounded-xl px-3.5 py-2.5 text-xs"
                  />
                  <label className="liquid-glass inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-violet-800">
                    {uploading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    Unggah Poster
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) uploadImage(f, "proker", setPrImage);
                        e.target.value = "";
                      }}
                      className="hidden"
                    />
                  </label>
                </div>
                <textarea
                  rows={2}
                  required
                  value={prSummary}
                  onChange={(e) => setPrSummary(e.target.value)}
                  placeholder="Ringkasan singkat proker"
                  className="macos-input rounded-xl px-3.5 py-2.5 text-xs sm:col-span-2 lg:col-span-3"
                />
                <textarea
                  rows={3}
                  value={prDescription}
                  onChange={(e) => setPrDescription(e.target.value)}
                  placeholder="Deskripsi lengkap proker"
                  className="macos-input rounded-xl px-3.5 py-2.5 text-xs sm:col-span-2 lg:col-span-3"
                />
                <textarea
                  rows={3}
                  value={prHighlights}
                  onChange={(e) => setPrHighlights(e.target.value)}
                  placeholder="Highlight kegiatan (1 poin per baris)"
                  className="macos-input rounded-xl px-3.5 py-2.5 text-xs sm:col-span-2 lg:col-span-3"
                />
                <label className="flex items-center gap-2 text-xs font-medium text-slate-700 sm:col-span-2">
                  <input
                    type="checkbox"
                    checked={prRegOpen}
                    onChange={(e) => setPrRegOpen(e.target.checked)}
                    className="h-4 w-4 rounded text-violet-700"
                  />
                  Buka formulir pendaftaran peserta di halaman Proker
                </label>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowProkerForm(false)}
                  className="liquid-glass-subtle rounded-full px-4 py-2 text-xs font-semibold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="btn-purple-glass rounded-full px-5 py-2 text-xs font-semibold"
                >
                  {busy ? "Menyimpan..." : editingProkerId ? "Simpan Proker" : "Tambah Proker"}
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {programs.map((p) => (
              <div
                key={p.id}
                className="liquid-glass-subtle flex items-start justify-between gap-3 rounded-2xl p-4"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <img
                    src={p.image}
                    alt={p.title}
                    loading="lazy"
                    decoding="async"
                    className="h-14 w-20 shrink-0 rounded-xl object-cover bg-violet-100"
                  />
                  <div className="min-w-0">
                    <span className="rounded-full bg-violet-600/12 px-2 py-0.5 font-mono text-[10px] font-semibold text-violet-800">
                      Bidang {p.bidang} · {p.status}
                    </span>
                    <p className="mt-1 text-sm font-bold text-slate-900 line-clamp-2">
                      {p.title}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500">{p.date}</p>
                  </div>
                </div>
                <div className="flex shrink-0 gap-1">
                  <button
                    type="button"
                    onClick={() => openEditProker(p)}
                    className="rounded-lg p-1.5 text-violet-700 hover:bg-white"
                    title="Edit proker"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteProker(p.id)}
                    className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                    title="Hapus proker"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SECTION: GALERI */}
      {section === "galeri" && (
        <div className="space-y-4">
          {showGalForm && (
            <form
              onSubmit={handleSaveGal}
              className="liquid-glass rounded-3xl p-5 sm:p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">
                  {editingGalId ? "Edit Dokumentasi Galeri" : "Tambah Foto Galeri Baru"}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowGalForm(false)}
                  className="rounded-full p-1 text-slate-500 hover:bg-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  value={gTitle}
                  onChange={(e) => setGTitle(e.target.value)}
                  placeholder="Judul Dokumentasi"
                  className="macos-input rounded-xl px-3.5 py-2.5 text-xs sm:col-span-2"
                />
                <select
                  value={gCategory}
                  onChange={(e) =>
                    setGCategory(e.target.value as Exclude<GalleryCategory, "Semua">)
                  }
                  className="macos-input rounded-xl px-3.5 py-2.5 text-xs font-semibold"
                >
                  <option value="PSDM & Akademik">PSDM & Akademik</option>
                  <option value="BKS & Sosial">BKS & Sosial</option>
                  <option value="HUMAS & Eksternal">HUMAS & Eksternal</option>
                  <option value="BEKRAF & Kreatif">BEKRAF & Kreatif</option>
                  <option value="MEDINKOM & Media">MEDINKOM & Media</option>
                </select>
                <select
                  value={gSpan}
                  onChange={(e) => setGSpan(e.target.value as "normal" | "wide")}
                  className="macos-input rounded-xl px-3.5 py-2.5 text-xs font-semibold"
                >
                  <option value="normal">Ukuran Grid: Normal</option>
                  <option value="wide">Ukuran Grid: Lebar (2 Kolom)</option>
                </select>
                <input
                  type="text"
                  value={gDate}
                  onChange={(e) => setGDate(e.target.value)}
                  placeholder="Tanggal / Bulan"
                  className="macos-input rounded-xl px-3.5 py-2.5 text-xs"
                />
                <input
                  type="text"
                  value={gLocation}
                  onChange={(e) => setGLocation(e.target.value)}
                  placeholder="Lokasi"
                  className="macos-input rounded-xl px-3.5 py-2.5 text-xs"
                />
                <div className="flex gap-2 sm:col-span-2">
                  <input
                    type="text"
                    required
                    value={gImage}
                    onChange={(e) => setGImage(e.target.value)}
                    placeholder="URL Gambar"
                    className="macos-input flex-1 rounded-xl px-3.5 py-2.5 text-xs"
                  />
                  <label className="liquid-glass inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-violet-800">
                    {uploading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    Unggah Foto
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) uploadImage(f, "galeri", setGImage);
                        e.target.value = "";
                      }}
                      className="hidden"
                    />
                  </label>
                </div>
                <textarea
                  rows={2}
                  value={gCaption}
                  onChange={(e) => setGCaption(e.target.value)}
                  placeholder="Caption dokumentasi kegiatan"
                  className="macos-input rounded-xl px-3.5 py-2.5 text-xs sm:col-span-2"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowGalForm(false)}
                  className="liquid-glass-subtle rounded-full px-4 py-2 text-xs font-semibold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="btn-purple-glass rounded-full px-5 py-2 text-xs font-semibold"
                >
                  {busy ? "Menyimpan..." : editingGalId ? "Simpan Galeri" : "Tambah Foto"}
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {gallery.map((g) => (
              <div
                key={g.id}
                className="liquid-glass-subtle overflow-hidden rounded-2xl p-3 space-y-2.5"
              >
                <img
                  src={g.image}
                  alt={g.title}
                  loading="lazy"
                  decoding="async"
                  className="aspect-[16/10] w-full rounded-xl object-cover bg-violet-100"
                />
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="font-mono text-[10px] font-semibold text-violet-700">
                      {g.category}
                    </span>
                    <p className="text-sm font-bold text-slate-900 line-clamp-1">
                      {g.title}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <button
                      type="button"
                      onClick={() => openEditGal(g)}
                      className="rounded-lg p-1.5 text-violet-700 hover:bg-white"
                      title="Edit galeri"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteGal(g.id)}
                      className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                      title="Hapus galeri"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      {/* SECTION: ASPIRASI MODERATION */}
      {section === "aspirasi" && (
        <div className="tab-panel-enter space-y-4">
          <div className="liquid-glass-subtle rounded-2xl p-4 text-xs text-slate-600">
            <strong className="text-slate-900">Moderasi Aspirasi Publik:</strong> Pilih
            aspirasi mana yang <strong>Ditampilkan</strong> atau{" "}
            <strong>Disembunyikan</strong> di halaman publik <code>/aspirasi</code>, serta
            perbarui status & tanggapan resmi HMSI.
          </div>

          {aspirations.length === 0 ? (
            <div className="liquid-glass rounded-3xl p-8 text-center text-xs text-slate-500">
              Belum ada aspirasi masuk.
            </div>
          ) : (
            <div className="space-y-3">
              {aspirations.map((asp) => {
                const draftResp = responseDrafts[asp.id] ?? asp.response;
                return (
                  <div
                    key={asp.id}
                    className="liquid-glass-subtle rounded-2xl p-4 sm:p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-bold text-violet-700">
                            {asp.ticketCode}
                          </span>
                          <span className="rounded-full bg-violet-600/12 px-2.5 py-0.5 text-[10px] font-semibold text-violet-800">
                            {asp.category}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold ${
                              asp.isVisible
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-slate-200 text-slate-700"
                            }`}
                          >
                            {asp.isVisible ? (
                              <>
                                <Eye className="h-3 w-3" />
                                Ditampilkan di Publik
                              </>
                            ) : (
                              <>
                                <EyeOff className="h-3 w-3" />
                                Disembunyikan
                              </>
                            )}
                          </span>
                        </div>
                        <h4 className="mt-2 text-sm font-bold text-slate-900">
                          {asp.title}
                        </h4>
                        <p className="mt-1 text-xs leading-relaxed text-slate-600">
                          {asp.summary}
                        </p>
                        <p className="mt-1 font-mono text-[10px] text-slate-500">
                          Pengirim: {asp.senderLabel} · {asp.date}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleToggleAspirationVisibility(asp)}
                          className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                            asp.isVisible
                              ? "liquid-glass text-amber-700 hover:bg-amber-50"
                              : "btn-purple-glass"
                          }`}
                        >
                          {asp.isVisible ? (
                            <>
                              <EyeOff className="h-3.5 w-3.5" />
                              Sembunyikan
                            </>
                          ) : (
                            <>
                              <Eye className="h-3.5 w-3.5" />
                              Tampilkan
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteAspiration(asp)}
                          className="rounded-full p-2 text-rose-600 hover:bg-rose-50"
                          title="Hapus aspirasi"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    {/* Status & Tanggapan Editor */}
                    <div className="grid grid-cols-1 gap-2 border-t border-violet-200/40 pt-3 sm:grid-cols-12">
                      <select
                        value={asp.status}
                        onChange={(e) =>
                          handleUpdateAspirationMeta(
                            asp,
                            e.target.value as AspirationStatus,
                            draftResp
                          )
                        }
                        className="macos-input rounded-xl px-3 py-2 text-xs font-semibold sm:col-span-3"
                      >
                        <option value="Diterima">Status: Diterima</option>
                        <option value="Diproses">Status: Diproses</option>
                        <option value="Selesai">Status: Selesai</option>
                      </select>
                      <input
                        type="text"
                        value={draftResp}
                        onChange={(e) =>
                          setResponseDrafts((prev) => ({
                            ...prev,
                            [asp.id]: e.target.value,
                          }))
                        }
                        placeholder="Tulis tanggapan resmi pengurus..."
                        className="macos-input rounded-xl px-3 py-2 text-xs sm:col-span-7"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          handleUpdateAspirationMeta(asp, asp.status, draftResp)
                        }
                        className="btn-purple-glass inline-flex items-center justify-center gap-1 rounded-full px-3 py-2 text-xs font-semibold sm:col-span-2"
                      >
                        <Save className="h-3.5 w-3.5" />
                        Simpan
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
