"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
  Cloud,
  FolderOpen,
  RefreshCw,
  Trash2,
  Check,
  HardDrive,
  Pencil,
  X,
  CheckSquare,
} from "lucide-react";
import {
  DEFAULT_HERO_MEDIA,
  extractYouTubeId,
  type HeroMediaConfig,
  type HeroMediaType,
} from "@/data/heroMedia";
import type { MediaLibraryItem } from "@/lib/db";
import { HeroMediaShowcase } from "@/components/HeroMediaShowcase";
import { MacWindowHeader } from "@/components/MacWindowHeader";
import { useMacDialog } from "@/components/MacDialogProvider";

interface HeroMediaEditorProps {
  initialHeroMedia: HeroMediaConfig;
  onNotice: (type: "ok" | "err", text: string) => void;
}

function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Compress large images client-side (max 1920px, JPEG 0.82) so uploads succeed
 * reliably even on Vercel serverless without Cloudinary.
 */
async function compressImageIfNeeded(file: File): Promise<File> {
  if (!file.type.startsWith("image/") || file.type === "image/gif") return file;
  if (file.size <= 850 * 1024) return file;

  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const maxDim = 1920;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        if (width >= height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(file);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (!blob || blob.size >= file.size) {
            resolve(file);
            return;
          }
          const baseName = file.name.replace(/\.[^.]+$/, "");
          resolve(new File([blob], `${baseName}.jpg`, { type: "image/jpeg" }));
        },
        "image/jpeg",
        0.82
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };
    img.src = objectUrl;
  });
}

function uploadWithProgress(
  url: string,
  formData: FormData,
  onProgress: (pct: number) => void
): Promise<{ status: number; json: Record<string, unknown>; text: string }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", url, true);
    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable && ev.total > 0) {
        onProgress(Math.min(99, Math.round((ev.loaded / ev.total) * 100)));
      }
    };
    xhr.onload = () => {
      onProgress(100);
      const text = xhr.responseText || "";
      let json: Record<string, unknown> = {};
      try {
        json = JSON.parse(text);
      } catch {
        // non-JSON response (e.g. Vercel 413 HTML/text)
      }
      resolve({ status: xhr.status, json, text });
    };
    xhr.onerror = () => reject(new Error("Koneksi terputus saat mengunggah file."));
    xhr.send(formData);
  });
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

  // Upload status & visual selected file feedback
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [uploadingPoster, setUploadingPoster] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStage, setUploadStage] = useState("");
  const [uploadError, setUploadError] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFileInfo, setSelectedFileInfo] = useState<{
    name: string;
    size: number;
    mediaType: "image" | "video";
    previewUrl: string;
    storage?: string;
    done?: boolean;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Cloud Media Library state
  const [libraryItems, setLibraryItems] = useState<MediaLibraryItem[]>([]);
  const [libraryLoading, setLibraryLoading] = useState(true);
  const [cloudinaryConfigured, setCloudinaryConfigured] = useState(false);
  const [cloudName, setCloudName] = useState<string | null>(null);
  const [libraryFilter, setLibraryFilter] = useState<
    "all" | "image" | "video" | "cloudinary"
  >("all");
  const [selectMode, setSelectMode] = useState(false);
  const [selectedUrls, setSelectedUrls] = useState<string[]>([]);
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [renamingUrl, setRenamingUrl] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState("");
  const [renamingBusy, setRenamingBusy] = useState(false);

  const ytValid =
    form.mediaType !== "youtube" || Boolean(extractYouTubeId(form.url));

  const fetchLibrary = useCallback(async () => {
    setLibraryLoading(true);
    try {
      const res = await fetch("/api/media/library", { cache: "no-store" });
      if (!res.ok) return;
      const json = await res.json();
      setCloudinaryConfigured(Boolean(json.cloudinaryConfigured));
      setCloudName(json.cloudName || null);
      if (Array.isArray(json.items)) {
        setLibraryItems(json.items);
      }
    } catch {
      // ignore
    } finally {
      setLibraryLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLibrary();
  }, [fetchLibrary]);

  const filteredLibrary = useMemo(() => {
    return libraryItems.filter((item) => {
      if (libraryFilter === "image") return item.mediaType === "image";
      if (libraryFilter === "video") return item.mediaType === "video";
      if (libraryFilter === "cloudinary") return item.storage === "cloudinary";
      return true;
    });
  }, [libraryFilter, libraryItems]);

  const handleFileUpload = async (
    rawFile: File,
    target: "media" | "poster"
  ) => {
    const isVideo = rawFile.type.startsWith("video/");
    const isImage = rawFile.type.startsWith("image/");

    if (!isImage && !isVideo) {
      const msg =
        "Format file tidak didukung. Pilih gambar (JPG, PNG, WEBP, GIF) atau video (MP4, WEBM, MOV).";
      setUploadError(msg);
      onNotice("err", msg);
      return;
    }

    if (target === "poster" && !isImage) {
      onNotice("err", "Poster/thumbnail harus berupa file gambar.");
      return;
    }

    setUploadError("");
    setUploadProgress(5);
    if (target === "media") {
      setUploadingMedia(true);
      const localPreview = URL.createObjectURL(rawFile);
      setSelectedFileInfo({
        name: rawFile.name,
        size: rawFile.size,
        mediaType: isVideo ? "video" : "image",
        previewUrl: localPreview,
        done: false,
      });
    } else {
      setUploadingPoster(true);
    }

    try {
      // Step 1: Check if Direct Signed Cloudinary Upload is available (bypasses Vercel 4.5MB limit!)
      setUploadStage("Menyiapkan jalur upload...");
      const signRes = await fetch("/api/upload/sign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          folder: "hero",
          resourceType: isVideo ? "video" : "image",
        }),
      });
      const signJson = await signRes.json().catch(() => ({}));

      if (signRes.ok && signJson.configured && signJson.uploadUrl) {
        // Direct Browser -> Cloudinary Upload (supports large videos up to 100 MB!)
        setUploadStage(
          isVideo
            ? "Mengunggah video langsung ke Cloudinary..."
            : "Mengunggah foto langsung ke Cloudinary..."
        );
        const fd = new FormData();
        fd.append("file", rawFile);
        fd.append("api_key", signJson.apiKey);
        fd.append("timestamp", signJson.timestamp);
        fd.append("folder", signJson.folder);
        fd.append("signature", signJson.signature);

        const upRes = await uploadWithProgress(
          signJson.uploadUrl,
          fd,
          setUploadProgress
        );

        const secureUrl =
          typeof upRes.json.secure_url === "string" ? upRes.json.secure_url : "";
        const publicId =
          typeof upRes.json.public_id === "string" ? upRes.json.public_id : undefined;

        if (upRes.status < 200 || upRes.status >= 300 || !secureUrl) {
          const cldErr =
            typeof (upRes.json.error as { message?: string } | undefined)?.message ===
            "string"
              ? (upRes.json.error as { message: string }).message
              : `Upload Cloudinary gagal (HTTP ${upRes.status}).`;
          throw new Error(cldErr);
        }

        // Catalog in Cloud Media Library
        await fetch("/api/media/library", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            url: secureUrl,
            mediaType: isVideo ? "video" : "image",
            name: rawFile.name,
            folder: "hero",
            storage: "cloudinary",
            publicId,
            bytes: rawFile.size,
          }),
        }).catch(() => undefined);

        if (target === "media") {
          const detectedType: HeroMediaType = isVideo ? "video" : "image";
          setForm((prev) => ({
            ...prev,
            mediaType: detectedType,
            url: secureUrl,
          }));
          setSelectedFileInfo((prev) =>
            prev ? { ...prev, storage: "Cloudinary CDN", done: true } : null
          );
          onNotice(
            "ok",
            `${isVideo ? "Video" : "Foto"} "${rawFile.name}" berhasil diunggah ke Cloudinary! Klik Simpan Media Beranda untuk menayangkan.`
          );
        } else {
          setForm((prev) => ({ ...prev, posterUrl: secureUrl }));
          onNotice("ok", "Thumbnail/poster video berhasil diunggah ke Cloudinary!");
        }
        fetchLibrary();
        return;
      }

      // Step 2: Fallback via /api/upload (auto-compress images on client so never hits 4.5MB/1.2MB limit!)
      let fileToSend = rawFile;
      if (isImage) {
        setUploadStage("Mengompres gambar otomatis agar ringan...");
        fileToSend = await compressImageIfNeeded(rawFile);
      } else if (rawFile.size > 4.2 * 1024 * 1024) {
        throw new Error(
          `Ukuran video ${formatFileSize(rawFile.size)} melebihi batas upload Vercel (4.5 MB) karena Cloudinary belum dikonfigurasi. Tambahkan env CLOUDINARY_* di Vercel atau gunakan opsi Link YouTube.`
        );
      }

      setUploadStage("Mengunggah ke server...");
      const fd = new FormData();
      fd.append("file", fileToSend);
      fd.append("folder", "hero");

      const upRes = await uploadWithProgress("/api/upload", fd, setUploadProgress);
      if (upRes.status === 413) {
        const serverErr =
          typeof upRes.json.error === "string"
            ? upRes.json.error
            : "Ukuran file terlalu besar untuk hosting serverless tanpa Cloudinary. Kompres file atau tambahkan env CLOUDINARY_* di Vercel.";
        throw new Error(serverErr);
      }
      if (upRes.status < 200 || upRes.status >= 300 || !upRes.json.url) {
        const serverErr =
          typeof upRes.json.error === "string"
            ? upRes.json.error
            : `Gagal mengunggah file (HTTP ${upRes.status}).`;
        throw new Error(serverErr);
      }

      const uploadedUrl = String(upRes.json.url);
      const storageLabel =
        upRes.json.storage === "cloudinary"
          ? "Cloudinary CDN"
          : upRes.json.storage === "local"
          ? "Server Lokal"
          : "Inline Storage";

      if (target === "media") {
        const detectedType: HeroMediaType =
          upRes.json.mediaType === "video" || isVideo ? "video" : "image";
        setForm((prev) => ({
          ...prev,
          mediaType: detectedType,
          url: uploadedUrl,
        }));
        setSelectedFileInfo((prev) =>
          prev
            ? {
                ...prev,
                size: fileToSend.size,
                storage: storageLabel,
                done: true,
              }
            : null
        );
        onNotice(
          "ok",
          `${detectedType === "video" ? "Video" : "Foto"} "${rawFile.name}" berhasil diunggah (${storageLabel})! Klik Simpan Media Beranda untuk menayangkan.`
        );
      } else {
        setForm((prev) => ({ ...prev, posterUrl: uploadedUrl }));
        onNotice("ok", "Thumbnail/poster video berhasil diunggah!");
      }
      fetchLibrary();
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Gagal mengunggah media.";
      setUploadError(msg);
      onNotice("err", msg);
    } finally {
      setUploadingMedia(false);
      setUploadingPoster(false);
      setUploadStage("");
    }
  };

  const handleSelectFromLibrary = (item: MediaLibraryItem) => {
    setUploadError("");
    setForm((prev) => ({
      ...prev,
      mediaType: item.mediaType,
      url: item.url,
    }));
    setSelectedFileInfo({
      name: item.name,
      size: item.bytes || 0,
      mediaType: item.mediaType,
      previewUrl: item.url,
      storage:
        item.storage === "cloudinary"
          ? "Cloudinary CDN"
          : item.storage === "local"
          ? "Server Lokal"
          : "Library",
      done: true,
    });
    onNotice(
      "ok",
      `Media "${item.name}" dipilih! Klik Simpan Media Beranda untuk menayangkan di halaman utama.`
    );
  };

  const handleDeleteFromLibrary = async (item: MediaLibraryItem) => {
    const ok = await confirmAction({
      title: "Hapus Media dari Library?",
      message: `Hapus "${item.name}" dari Cloud Media Library?`,
      confirmLabel: "Hapus",
      cancelLabel: "Batal",
      tone: "danger",
    });
    if (!ok) return;

    try {
      const params = new URLSearchParams({
        url: item.url,
        mediaType: item.mediaType,
      });
      if (item.publicId) params.set("publicId", item.publicId);
      const res = await fetch(`/api/media/library?${params.toString()}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Gagal menghapus media.");
      setLibraryItems((prev) => prev.filter((x) => x.url !== item.url));
      setSelectedUrls((prev) => prev.filter((u) => u !== item.url));
      onNotice("ok", `Media "${item.name}" berhasil dihapus dari library.`);
    } catch (err) {
      onNotice(
        "err",
        err instanceof Error ? err.message : "Gagal menghapus media."
      );
    }
  };

  const toggleSelectUrl = (url: string) => {
    setSelectedUrls((prev) =>
      prev.includes(url) ? prev.filter((u) => u !== url) : [...prev, url]
    );
  };

  const handleBulkDelete = async () => {
    const targets = libraryItems.filter(
      (i) => i.folder !== "bawaan" && selectedUrls.includes(i.url)
    );
    if (targets.length === 0) return;

    const ok = await confirmAction({
      title: `Hapus ${targets.length} File Sekaligus?`,
      message: `${targets.length} file terpilih akan dihapus permanen dari Cloud Media Library (termasuk Cloudinary).`,
      confirmLabel: `Hapus ${targets.length} File`,
      cancelLabel: "Batal",
      tone: "danger",
    });
    if (!ok) return;

    setBulkDeleting(true);
    try {
      const res = await fetch("/api/media/library", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: targets.map((t) => ({
            url: t.url,
            publicId: t.publicId,
            mediaType: t.mediaType,
          })),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json.error || "Gagal menghapus file terpilih.");
      }

      const removedSet = new Set(targets.map((t) => t.url));
      setLibraryItems((prev) => prev.filter((x) => !removedSet.has(x.url)));
      setSelectedUrls([]);
      setSelectMode(false);
      onNotice("ok", `${targets.length} file berhasil dihapus dari Cloud Library!`);
    } catch (err) {
      onNotice(
        "err",
        err instanceof Error ? err.message : "Gagal menghapus file terpilih."
      );
    } finally {
      setBulkDeleting(false);
    }
  };

  const handleStartRename = (item: MediaLibraryItem) => {
    setRenamingUrl(item.url);
    setRenameDraft(item.name.replace(/\.[^.]+$/, ""));
  };

  const handleConfirmRename = async (item: MediaLibraryItem) => {
    const trimmed = renameDraft.trim();
    if (!trimmed) {
      onNotice("err", "Nama file baru tidak boleh kosong.");
      return;
    }

    setRenamingBusy(true);
    try {
      const res = await fetch("/api/media/library", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: item.url,
          publicId: item.publicId,
          mediaType: item.mediaType,
          newName: trimmed,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.item) {
        throw new Error(json.error || "Gagal mengubah nama file.");
      }

      const updated = json.item as MediaLibraryItem;
      setLibraryItems((prev) =>
        prev.map((x) => (x.url === item.url ? { ...x, ...updated } : x))
      );
      if (form.url === item.url && updated.url !== item.url) {
        setForm((prev) => ({ ...prev, url: updated.url }));
      }
      setRenamingUrl(null);
      setRenameDraft("");
      onNotice("ok", `Nama file diubah menjadi "${updated.name}"!`);
    } catch (err) {
      onNotice(
        "err",
        err instanceof Error ? err.message : "Gagal mengubah nama file."
      );
    } finally {
      setRenamingBusy(false);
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
      onNotice("ok", "Foto/Video halaman utama berhasil diperbarui dan tayang!");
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
      setSelectedFileInfo(null);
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

      {/* Media Type Selector + Drag & Drop Uploader */}
      <div className="liquid-glass rounded-2xl p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-violet-700">
              1. Pilih & Unggah Media Utama
            </p>
            <p className="mt-0.5 text-xs text-slate-600">
              Unggah foto/video langsung dari perangkat, pilih dari Cloud Library, atau tempel link YouTube.
            </p>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[11px] font-semibold ${
              cloudinaryConfigured
                ? "bg-emerald-100 text-emerald-800"
                : "bg-amber-100 text-amber-800"
            }`}
          >
            {cloudinaryConfigured ? (
              <>
                <Cloud className="h-3.5 w-3.5" />
                Cloud Aktif ({cloudName})
              </>
            ) : (
              <>
                <HardDrive className="h-3.5 w-3.5" />
                Mode Tanpa Cloudinary (Foto Auto-Kompres)
              </>
            )}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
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
              desc: cloudinaryConfigured
                ? "MP4/WebM/MOV via Cloud"
                : "MP4/WebM (butuh Cloudinary di Vercel)",
              icon: <Film className="h-4 w-4" />,
            },
            {
              type: "youtube" as const,
              label: "Link YouTube",
              desc: "Ringan & langsung jalan",
              icon: <Youtube className="h-4 w-4" />,
            },
          ].map((opt) => {
            const active = form.mediaType === opt.type;
            return (
              <button
                key={opt.type}
                type="button"
                onClick={() => {
                  setUploadError("");
                  setForm((prev) => ({ ...prev, mediaType: opt.type }));
                }}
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

        {/* Visual Drag & Drop Upload Zone (Foto / Video) */}
        {form.mediaType !== "youtube" && (
          <div className="space-y-3">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                const f = e.dataTransfer.files?.[0];
                if (f) handleFileUpload(f, "media");
              }}
              onClick={() => !uploadingMedia && fileInputRef.current?.click()}
              className={`cursor-pointer rounded-2xl border-2 border-dashed p-5 text-center transition ${
                isDragging
                  ? "border-violet-600 bg-violet-100/70"
                  : "border-violet-300/80 bg-white/65 hover:border-violet-500 hover:bg-violet-50/50"
              }`}
            >
              <input
                ref={fileInputRef}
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
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-100 text-violet-700">
                {uploadingMedia ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <Upload className="h-5 w-5" />
                )}
              </div>
              <p className="mt-2.5 text-sm font-bold text-slate-900">
                {uploadingMedia
                  ? uploadStage || "Sedang mengunggah..."
                  : form.mediaType === "video"
                  ? "Klik atau seret file Video (MP4 / WebM / MOV) ke sini"
                  : "Klik atau seret file Foto (JPG / PNG / WEBP) ke sini"}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {cloudinaryConfigured
                  ? "Upload langsung ke Cloudinary CDN (mendukung foto & video besar tanpa batas Vercel)."
                  : form.mediaType === "video"
                  ? "Untuk upload video besar di Vercel, aktifkan env CLOUDINARY_* atau pilih tab Link YouTube."
                  : "Foto otomatis dikompres agar ringan dan langsung berhasil diunggah."}
              </p>

              {/* Progress Bar */}
              {uploadingMedia && (
                <div className="mx-auto mt-3 max-w-sm space-y-1">
                  <div className="h-2 w-full overflow-hidden rounded-full bg-violet-200">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-600 transition-all duration-200"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                  <p className="font-mono text-[11px] font-semibold text-violet-800">
                    {uploadProgress}%
                  </p>
                </div>
              )}
            </div>

            {/* Selected / Uploaded File Card (Clearly shows WHICH file was uploaded!) */}
            {selectedFileInfo && (
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-violet-200/80 bg-white/85 p-3">
                <div className="flex items-center gap-3 min-w-0">
                  {selectedFileInfo.mediaType === "video" ? (
                    <video
                      src={selectedFileInfo.previewUrl}
                      muted
                      className="h-12 w-16 shrink-0 rounded-xl bg-slate-900 object-cover"
                    />
                  ) : (
                    <img
                      src={selectedFileInfo.previewUrl}
                      alt={selectedFileInfo.name}
                      className="h-12 w-16 shrink-0 rounded-xl object-cover"
                    />
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-slate-900">
                      {selectedFileInfo.name}
                    </p>
                    <p className="mt-0.5 flex flex-wrap items-center gap-1.5 font-mono text-[10px] text-slate-500">
                      <span className="uppercase">{selectedFileInfo.mediaType}</span>
                      {selectedFileInfo.size > 0 && (
                        <span>· {formatFileSize(selectedFileInfo.size)}</span>
                      )}
                      {selectedFileInfo.storage && (
                        <span className="rounded-full bg-violet-100 px-2 py-0.5 text-violet-800 font-semibold">
                          {selectedFileInfo.storage}
                        </span>
                      )}
                    </p>
                  </div>
                </div>
                {selectedFileInfo.done ? (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-bold text-emerald-800">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Siap Disimpan
                  </span>
                ) : (
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin text-violet-600" />
                )}
              </div>
            )}

            {/* Clear Inline Error Alert */}
            {uploadError && (
              <div className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50/90 p-3.5 text-xs text-rose-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <div className="leading-relaxed">{uploadError}</div>
              </div>
            )}
          </div>
        )}

        {/* Direct URL / YouTube URL Input */}
        <div className="space-y-2">
          <label className="text-xs font-semibold text-slate-700">
            {form.mediaType === "youtube"
              ? "Tempel Link Video YouTube"
              : "Atau Tempel URL Media Langsung"}
          </label>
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
                ? "https://res.cloudinary.com/.../video.mp4"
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

      {/* CLOUD MEDIA LIBRARY BROWSER */}
      <div className="liquid-glass rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-violet-700">
              <FolderOpen className="h-4 w-4" />
              2. Cloud Media Library ({libraryItems.length} File)
            </p>
            <p className="mt-0.5 text-xs text-slate-600">
              Klik thumbnail untuk memakai di Beranda, ubah nama file dengan ikon pensil, atau aktifkan Pilih Banyak untuk hapus sekaligus.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setSelectMode((v) => !v);
                setSelectedUrls([]);
                setRenamingUrl(null);
              }}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                selectMode
                  ? "bg-rose-100 text-rose-800 border border-rose-200"
                  : "liquid-glass-subtle text-slate-700 hover:text-violet-800"
              }`}
            >
              <CheckSquare className="h-3.5 w-3.5" />
              {selectMode ? "Selesai Pilih" : "Pilih Banyak"}
            </button>
            <button
              type="button"
              onClick={fetchLibrary}
              disabled={libraryLoading}
              className="liquid-glass-subtle inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-slate-700 hover:text-violet-800"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${libraryLoading ? "animate-spin" : ""}`}
              />
              Segarkan
            </button>
          </div>
        </div>

        {/* Bulk Delete Action Bar */}
        {selectMode && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-rose-200/80 bg-rose-50/75 px-3.5 py-2.5 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold text-rose-900">
                {selectedUrls.length} file dipilih
              </span>
              <button
                type="button"
                onClick={() => {
                  const deletable = filteredLibrary
                    .filter((i) => i.folder !== "bawaan")
                    .map((i) => i.url);
                  setSelectedUrls(deletable);
                }}
                className="rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 border border-slate-200 hover:bg-slate-50"
              >
                Pilih Semua ({filteredLibrary.filter((i) => i.folder !== "bawaan").length})
              </button>
              {selectedUrls.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedUrls([])}
                  className="text-[11px] font-semibold text-slate-600 hover:underline"
                >
                  Kosongkan
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={handleBulkDelete}
              disabled={selectedUrls.length === 0 || bulkDeleting}
              className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
            >
              {bulkDeleting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Trash2 className="h-3.5 w-3.5" />
              )}
              Hapus Terpilih ({selectedUrls.length})
            </button>
          </div>
        )}

        <div className="flex flex-wrap gap-1.5">
          {[
            { value: "all" as const, label: `Semua (${libraryItems.length})` },
            {
              value: "image" as const,
              label: `Foto (${libraryItems.filter((i) => i.mediaType === "image").length})`,
            },
            {
              value: "video" as const,
              label: `Video (${libraryItems.filter((i) => i.mediaType === "video").length})`,
            },
            {
              value: "cloudinary" as const,
              label: `Cloudinary (${libraryItems.filter((i) => i.storage === "cloudinary").length})`,
            },
          ].map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setLibraryFilter(tab.value)}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                libraryFilter === tab.value
                  ? "btn-purple-glass"
                  : "bg-white/80 text-slate-700 hover:text-violet-800"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {libraryLoading ? (
          <div className="py-8 text-center text-xs text-slate-500">
            <Loader2 className="mx-auto mb-2 h-5 w-5 animate-spin text-violet-600" />
            Memuat Cloud Media Library...
          </div>
        ) : filteredLibrary.length === 0 ? (
          <div className="rounded-2xl bg-white/60 p-6 text-center text-xs text-slate-500">
            Belum ada file di kategori ini. Unggah foto/video di atas untuk menyimpannya ke library.
          </div>
        ) : (
          <div className="grid max-h-96 grid-cols-2 gap-3 overflow-y-auto pr-1 sm:grid-cols-3 lg:grid-cols-4">
            {filteredLibrary.map((item) => {
              const isSelectedForHero = form.url === item.url;
              const isDeletable = item.folder !== "bawaan";
              const isChecked = selectedUrls.includes(item.url);
              const isRenaming = renamingUrl === item.url;

              return (
                <div
                  key={item.id}
                  className={`group relative flex flex-col overflow-hidden rounded-2xl border bg-white/85 transition ${
                    selectMode && isChecked
                      ? "border-rose-500 ring-2 ring-rose-400/50"
                      : isSelectedForHero
                      ? "border-violet-600 ring-2 ring-violet-500/40"
                      : "border-white hover:border-violet-300"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      if (selectMode) {
                        if (isDeletable) toggleSelectUrl(item.url);
                      } else {
                        handleSelectFromLibrary(item);
                      }
                    }}
                    className={`relative aspect-[16/10] w-full overflow-hidden bg-slate-100 text-left ${
                      selectMode && !isDeletable ? "opacity-55 cursor-not-allowed" : ""
                    }`}
                  >
                    {item.mediaType === "video" ? (
                      <video
                        src={item.url}
                        muted
                        preload="metadata"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <img
                        src={item.url}
                        alt={item.name}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    )}
                    <span className="absolute left-2 top-2 rounded-full bg-slate-950/70 px-2 py-0.5 font-mono text-[9px] font-bold uppercase text-white">
                      {item.mediaType === "video" ? "VIDEO" : "FOTO"}
                    </span>
                    {selectMode && isDeletable ? (
                      <span
                        className={`absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-md border shadow ${
                          isChecked
                            ? "border-rose-600 bg-rose-600 text-white"
                            : "border-white/90 bg-white/85 text-transparent"
                        }`}
                      >
                        <Check className="h-3.5 w-3.5" />
                      </span>
                    ) : (
                      isSelectedForHero && (
                        <span className="absolute right-2 top-2 inline-flex items-center gap-0.5 rounded-full bg-violet-600 px-2 py-0.5 text-[9px] font-bold text-white shadow">
                          <Check className="h-2.5 w-2.5" />
                          Dipilih
                        </span>
                      )
                    )}
                  </button>

                  <div className="p-2">
                    {isRenaming ? (
                      <div className="flex items-center gap-1">
                        <input
                          type="text"
                          value={renameDraft}
                          onChange={(e) => setRenameDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              handleConfirmRename(item);
                            } else if (e.key === "Escape") {
                              setRenamingUrl(null);
                            }
                          }}
                          autoFocus
                          disabled={renamingBusy}
                          placeholder="Nama baru..."
                          className="min-w-0 flex-1 rounded-lg border border-violet-300 bg-white px-2 py-1 text-[11px] text-slate-900 focus:border-violet-600 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => handleConfirmRename(item)}
                          disabled={renamingBusy}
                          title="Simpan nama"
                          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-violet-600 text-white hover:bg-violet-700 disabled:opacity-50"
                        >
                          {renamingBusy ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <Check className="h-3 w-3" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => setRenamingUrl(null)}
                          disabled={renamingBusy}
                          title="Batal"
                          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-1">
                        <div className="min-w-0 flex-1">
                          <p
                            className="truncate text-[11px] font-bold text-slate-900"
                            title={item.name}
                          >
                            {item.name}
                          </p>
                          <p className="font-mono text-[9px] text-slate-500">
                            {item.storage === "cloudinary" ? "Cloud" : item.folder}
                            {item.bytes ? ` · ${formatFileSize(item.bytes)}` : ""}
                          </p>
                        </div>
                        {isDeletable && !selectMode && (
                          <div className="flex shrink-0 items-center gap-0.5">
                            <button
                              type="button"
                              onClick={() => handleStartRename(item)}
                              title="Ubah nama file"
                              className="flex h-6 w-6 items-center justify-center rounded-lg text-slate-400 hover:bg-violet-50 hover:text-violet-700"
                            >
                              <Pencil className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteFromLibrary(item)}
                              title="Hapus dari library"
                              className="flex h-6 w-6 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Overlay HUD Editor */}
      <div className="liquid-glass rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-violet-700">
              3. Kartu Overlay di Atas Media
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
