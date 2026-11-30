"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  BellRing,
  Send,
  Smartphone,
  Monitor,
  Trash2,
  Loader2,
  RefreshCw,
  CheckCircle2,
  Users,
} from "lucide-react";
import type {
  NotificationCategory,
  SiteNotification,
} from "@/data/notifications";
import { useMacDialog } from "@/components/MacDialogProvider";

interface SubscriberStats {
  total: number;
  android: number;
  ios: number;
  desktop: number;
}

interface NotificationManagerPanelProps {
  initialNotifications?: SiteNotification[];
  initialSubscriberStats?: SubscriberStats;
  onNotice: (type: "ok" | "err", text: string) => void;
}

const QUICK_LINKS = [
  { label: "Beranda", url: "/" },
  { label: "Program Kerja", url: "/proker" },
  { label: "Berita", url: "/berita" },
  { label: "Portal Absensi", url: "/portal" },
  { label: "Aspirasi", url: "/aspirasi" },
  { label: "Galeri", url: "/galeri" },
];

export function NotificationManagerPanel({
  initialNotifications = [],
  initialSubscriberStats = { total: 0, android: 0, ios: 0, desktop: 0 },
  onNotice,
}: NotificationManagerPanelProps) {
  const { confirmAction } = useMacDialog();
  const [notifications, setNotifications] = useState<SiteNotification[]>(
    initialNotifications
  );
  const [stats, setStats] = useState<SubscriberStats>(initialSubscriberStats);
  const [refreshing, setRefreshing] = useState(false);

  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [category, setCategory] = useState<NotificationCategory>("Pengumuman");
  const [url, setUrl] = useState("/");
  const [sendPush, setSendPush] = useState(true);
  const [sending, setSending] = useState(false);

  const fetchLatest = useCallback(async () => {
    setRefreshing(true);
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      if (!res.ok) return;
      const json = await res.json();
      if (Array.isArray(json.notifications)) {
        setNotifications(json.notifications);
      }
      if (json.subscriberStats) {
        setStats(json.subscriberStats);
      }
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchLatest();
  }, [fetchLatest]);

  const handleBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) {
      onNotice("err", "Judul dan isi pesan notifikasi wajib diisi.");
      return;
    }

    const ok = await confirmAction({
      title: "Kirim Broadcast Notifikasi?",
      message: sendPush
        ? `Pesan "${title.trim()}" akan muncul di Pusat Notifikasi website dan dikirim sebagai Push Notification ke ${stats.total} perangkat aktif.`
        : `Pesan "${title.trim()}" akan ditambahkan ke Pusat Notifikasi website tanpa mengirim Push Notification.`,
      confirmLabel: "Kirim Sekarang",
      cancelLabel: "Batal",
      tone: "purple",
    });
    if (!ok) return;

    setSending(true);
    try {
      const res = await fetch("/api/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          body: body.trim(),
          category,
          url: url.trim() || "/",
          sendPush,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Gagal mengirim broadcast notifikasi.");
      }

      setNotifications((prev) => [json.notification, ...prev]);
      setTitle("");
      setBody("");
      window.dispatchEvent(new Event("hmsi-notifications-refresh"));

      const pr = json.pushResult;
      onNotice(
        "ok",
        sendPush
          ? `Notifikasi terkirim! Push berhasil ke ${pr?.sent ?? 0}/${pr?.total ?? 0} perangkat.`
          : "Notifikasi in-app berhasil dipublikasikan!"
      );
      fetchLatest();
    } catch (err) {
      onNotice(
        "err",
        err instanceof Error ? err.message : "Gagal mengirim notifikasi."
      );
    } finally {
      setSending(false);
    }
  };

  const handleDelete = async (item: SiteNotification) => {
    const ok = await confirmAction({
      title: "Hapus Riwayat Notifikasi?",
      message: `Notifikasi "${item.title}" akan dihapus dari Pusat Notifikasi website.`,
      confirmLabel: "Hapus",
      cancelLabel: "Batal",
      tone: "danger",
    });
    if (!ok) return;

    try {
      const res = await fetch(
        `/api/notifications?id=${encodeURIComponent(item.id)}`,
        { method: "DELETE" }
      );
      if (!res.ok) throw new Error("Gagal menghapus notifikasi.");
      setNotifications((prev) => prev.filter((n) => n.id !== item.id));
      window.dispatchEvent(new Event("hmsi-notifications-refresh"));
      onNotice("ok", "Notifikasi berhasil dihapus.");
    } catch (err) {
      onNotice(
        "err",
        err instanceof Error ? err.message : "Gagal menghapus notifikasi."
      );
    }
  };

  return (
    <div className="space-y-6">
      {/* Subscriber Stats */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-extrabold text-slate-900">
            Broadcast Notifikasi & PWA Push (Android / iOS)
          </h3>
          <p className="text-xs text-slate-600">
            Kirim pengumuman ke Pusat Notifikasi website dan Push Notification perangkat mahasiswa/pengurus.
          </p>
        </div>
        <button
          type="button"
          onClick={fetchLatest}
          disabled={refreshing}
          className="liquid-glass inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold text-slate-700 hover:text-violet-800"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
          />
          Segarkan Data
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="liquid-glass rounded-2xl p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <Users className="h-4 w-4 text-violet-600" />
            Total Subscriber
          </div>
          <p className="mt-1.5 text-2xl font-extrabold text-slate-900">
            {stats.total}
          </p>
        </div>
        <div className="liquid-glass rounded-2xl p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <Smartphone className="h-4 w-4 text-emerald-600" />
            Android
          </div>
          <p className="mt-1.5 text-2xl font-extrabold text-slate-900">
            {stats.android}
          </p>
        </div>
        <div className="liquid-glass rounded-2xl p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <Smartphone className="h-4 w-4 text-sky-600" />
            iOS (PWA)
          </div>
          <p className="mt-1.5 text-2xl font-extrabold text-slate-900">
            {stats.ios}
          </p>
        </div>
        <div className="liquid-glass rounded-2xl p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <Monitor className="h-4 w-4 text-amber-600" />
            Desktop
          </div>
          <p className="mt-1.5 text-2xl font-extrabold text-slate-900">
            {stats.desktop}
          </p>
        </div>
      </div>

      {/* Compose Form */}
      <form
        onSubmit={handleBroadcast}
        className="liquid-glass rounded-3xl p-5 sm:p-6 space-y-4"
      >
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <BellRing className="h-4 w-4 text-violet-600" />
          Buat Broadcast Pengumuman Baru
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label className="text-xs font-semibold text-slate-700">
              Judul Notifikasi
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={120}
              placeholder="Contoh: Rapat Koordinasi Pengurus HMSI Besok Pukul 16.00"
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white/85 px-3.5 py-2.5 text-sm text-slate-900 focus:border-violet-500 focus:outline-none"
              required
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700">
              Kategori
            </label>
            <select
              value={category}
              onChange={(e) =>
                setCategory(e.target.value as NotificationCategory)
              }
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white/85 px-3.5 py-2.5 text-sm text-slate-900 focus:border-violet-500 focus:outline-none"
            >
              <option value="Pengumuman">Pengumuman</option>
              <option value="Proker">Proker</option>
              <option value="Rapat">Rapat</option>
              <option value="Berita">Berita</option>
              <option value="Sistem">Sistem</option>
            </select>
          </div>
        </div>

        <div>
          <label className="text-xs font-semibold text-slate-700">
            Isi Pesan
          </label>
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            maxLength={400}
            rows={3}
            placeholder="Tulis detail singkat pengumuman yang akan tampil di layar kunci HP & Pusat Notifikasi..."
            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white/85 px-3.5 py-2.5 text-sm text-slate-900 focus:border-violet-500 focus:outline-none"
            required
          />
        </div>

        <div>
          <label className="text-xs font-semibold text-slate-700">
            Halaman Tujuan Saat Notifikasi Diklik
          </label>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {QUICK_LINKS.map((item) => (
              <button
                key={item.url}
                type="button"
                onClick={() => setUrl(item.url)}
                className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                  url === item.url
                    ? "bg-violet-600 text-white"
                    : "bg-white/80 text-slate-700 border border-slate-200 hover:bg-violet-50"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
          <input
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="/proker atau https://..."
            className="mt-2 w-full rounded-xl border border-slate-200 bg-white/85 px-3.5 py-2 text-xs text-slate-900 focus:border-violet-500 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={sendPush}
              onChange={(e) => setSendPush(e.target.checked)}
              className="h-4 w-4 rounded accent-violet-600"
            />
            Kirim juga sebagai Push Notification ke perangkat Android/iOS/Desktop ({stats.total} aktif)
          </label>

          <button
            type="submit"
            disabled={sending}
            className="btn-purple-glass inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-semibold disabled:opacity-60"
          >
            {sending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            {sending ? "Mengirim..." : "Kirim Broadcast"}
          </button>
        </div>
      </form>

      {/* Sent History */}
      <div className="space-y-3">
        <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Riwayat Notifikasi ({notifications.length})
        </p>
        {notifications.length === 0 ? (
          <div className="liquid-glass rounded-2xl p-6 text-center text-xs text-slate-500">
            Belum ada notifikasi yang dikirim.
          </div>
        ) : (
          <div className="space-y-2.5">
            {notifications.map((item) => (
              <div
                key={item.id}
                className="liquid-glass flex items-start justify-between gap-3 rounded-2xl p-4"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-violet-100 px-2.5 py-0.5 text-[10px] font-bold text-violet-800">
                      {item.category}
                    </span>
                    <span className="font-mono text-[10px] text-slate-500">
                      {new Date(item.createdAt).toLocaleString("id-ID", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </span>
                    {typeof item.pushedCount === "number" && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                        <CheckCircle2 className="h-3 w-3" />
                        Push: {item.pushedCount} perangkat
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-sm font-bold text-slate-900">
                    {item.title}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600">{item.body}</p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Oleh <span className="font-semibold">{item.createdBy}</span> ·
                    Target: <span className="font-mono">{item.url}</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(item)}
                  aria-label="Hapus notifikasi"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/80 text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
