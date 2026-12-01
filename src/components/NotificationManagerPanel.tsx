"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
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
  Target,
  Search,
} from "lucide-react";
import type {
  NotificationCategory,
  NotificationTargetType,
  SiteNotification,
} from "@/data/notifications";
import type { BidangCode, SafePengurus, UserRole } from "@/lib/db";
import { useMacDialog } from "@/components/MacDialogProvider";

interface SubscriberStats {
  total: number;
  android: number;
  ios: number;
  desktop: number;
}

interface NotificationManagerPanelProps {
  pengurusList?: SafePengurus[];
  initialNotifications?: SiteNotification[];
  initialSubscriberStats?: SubscriberStats;
  onNotice: (type: "ok" | "err", text: string) => void;
}

const QUICK_LINKS = [
  { label: "Portal Absensi", url: "/portal" },
  { label: "Beranda", url: "/" },
  { label: "Program Kerja", url: "/proker" },
  { label: "Berita", url: "/berita" },
  { label: "Aspirasi", url: "/aspirasi" },
  { label: "Galeri", url: "/galeri" },
];

const BIDANG_CHOICES: BidangCode[] = [
  "BPH",
  "PSDM",
  "BKS",
  "HUMAS",
  "BEKRAF",
  "MEDINKOM",
  "CALON",
];

const ROLE_CHOICES: { value: UserRole; label: string }[] = [
  { value: "superadmin", label: "Superadmin" },
  { value: "admin", label: "Admin Pelaksana" },
  { value: "user", label: "Pengurus (User)" },
  { value: "calon_pengurus", label: "Calon Pengurus" },
];

export function NotificationManagerPanel({
  pengurusList = [],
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
  const [url, setUrl] = useState("/portal");
  const [sendPush, setSendPush] = useState(true);
  const [sending, setSending] = useState(false);

  // Audience targeting state
  const [targetType, setTargetType] = useState<NotificationTargetType>("all");
  const [targetBidang, setTargetBidang] = useState<BidangCode[]>([]);
  const [targetRoles, setTargetRoles] = useState<UserRole[]>([]);
  const [targetUserIds, setTargetUserIds] = useState<string[]>([]);
  const [userSearch, setUserSearch] = useState("");

  const filteredPengurus = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return pengurusList;
    return pengurusList.filter(
      (p) =>
        p.nama.toLowerCase().includes(q) ||
        p.bidang.toLowerCase().includes(q) ||
        p.jabatan.toLowerCase().includes(q) ||
        p.npm.toLowerCase().includes(q)
    );
  }, [pengurusList, userSearch]);

  const estimatedRecipientCount = useMemo(() => {
    if (targetType === "all") return pengurusList.length;
    if (targetType === "pengurus") {
      return pengurusList.filter((p) => p.role !== "calon_pengurus").length;
    }
    if (targetType === "bidang") {
      return pengurusList.filter((p) => targetBidang.includes(p.bidang)).length;
    }
    if (targetType === "role") {
      return pengurusList.filter((p) => targetRoles.includes(p.role)).length;
    }
    return targetUserIds.length;
  }, [pengurusList, targetBidang, targetRoles, targetType, targetUserIds]);

  const fetchLatest = useCallback(async () => {
    setRefreshing(true);
    try {
      const res = await fetch("/api/notifications?scope=admin", {
        cache: "no-store",
      });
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

  const toggleItem = <T,>(list: T[], val: T, setter: (next: T[]) => void) => {
    if (list.includes(val)) {
      setter(list.filter((item) => item !== val));
    } else {
      setter([...list, val]);
    }
  };

  const handleBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) {
      onNotice("err", "Judul dan isi pesan notifikasi wajib diisi.");
      return;
    }
    if (targetType === "bidang" && targetBidang.length === 0) {
      onNotice("err", "Pilih minimal satu Bidang tujuan.");
      return;
    }
    if (targetType === "role" && targetRoles.length === 0) {
      onNotice("err", "Pilih minimal satu Role tujuan.");
      return;
    }
    if (targetType === "users" && targetUserIds.length === 0) {
      onNotice("err", "Pilih minimal satu pengguna tujuan.");
      return;
    }

    const targetDesc =
      targetType === "all"
        ? `semua akun (${pengurusList.length} pengurus & calon)`
        : targetType === "pengurus"
        ? `Khusus Pengurus (${estimatedRecipientCount} akun)`
        : targetType === "bidang"
        ? `Bidang ${targetBidang.join(", ")} (${estimatedRecipientCount} akun)`
        : targetType === "role"
        ? `Role ${targetRoles.join(", ")} (${estimatedRecipientCount} akun)`
        : `${targetUserIds.length} pengguna terpilih`;

    const ok = await confirmAction({
      title: "Kirim Notifikasi Terarah?",
      message: sendPush
        ? `Pesan "${title.trim()}" akan dikirim ke ${targetDesc} (In-App & Push Notification khusus penerima yang sudah login).`
        : `Pesan "${title.trim()}" akan dikirim ke ${targetDesc} di Pusat Notifikasi In-App.`,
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
          url: url.trim() || "/portal",
          sendPush,
          targetType,
          targetBidang,
          targetRoles,
          targetUserIds,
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
          ? `Notifikasi terkirim ke ${json.notification?.targetLabel || "target"}! Push berhasil ke ${pr?.sent ?? 0}/${pr?.total ?? 0} perangkat.`
          : `Notifikasi in-app berhasil dikirim ke ${json.notification?.targetLabel || "target"}!`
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
      title: "Hapus Permanen untuk Semua User?",
      message: `Notifikasi "${item.title}" akan dihapus permanen dari database.`,
      confirmLabel: "Hapus Permanen",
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
      onNotice("ok", "Notifikasi berhasil dihapus permanen.");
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
            Broadcast Notifikasi & PWA Push (Khusus Pengguna Login)
          </h3>
          <p className="text-xs text-slate-600">
            Atur tujuan notifikasi ke semua pengurus, bidang tertentu, role tertentu, atau individu spesifik.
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
            Subscriber Login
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
        className="liquid-glass rounded-3xl p-5 sm:p-6 space-y-5"
      >
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <BellRing className="h-4 w-4 text-violet-600" />
          Buat Broadcast Pengumuman Baru
        </div>

        {/* Target Audience Selector */}
        <div className="rounded-2xl border border-violet-200/70 bg-violet-50/45 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="inline-flex items-center gap-1.5 text-xs font-bold text-violet-950">
              <Target className="h-3.5 w-3.5 text-violet-600" />
              Tujuan Penerima Notifikasi
            </p>
            <span className="rounded-full bg-white/90 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-violet-800">
              Estimasi: {estimatedRecipientCount} akun
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {[
              { value: "pengurus" as const, label: "Khusus Pengurus" },
              { value: "all" as const, label: "Semua (+ Calon)" },
              { value: "bidang" as const, label: "Per Bidang" },
              { value: "role" as const, label: "Per Role" },
              { value: "users" as const, label: "Pilih Orang" },
            ].map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setTargetType(opt.value)}
                className={`rounded-xl px-3 py-2 text-xs font-semibold transition ${
                  targetType === opt.value
                    ? "bg-violet-600 text-white shadow-sm"
                    : "bg-white/80 text-slate-700 border border-white hover:bg-white"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {targetType === "bidang" && (
            <div className="flex flex-wrap gap-2 pt-1">
              {BIDANG_CHOICES.map((b) => {
                const selected = targetBidang.includes(b);
                return (
                  <button
                    key={b}
                    type="button"
                    onClick={() => toggleItem(targetBidang, b, setTargetBidang)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                      selected
                        ? "bg-violet-700 text-white"
                        : "bg-white text-slate-700 border border-slate-200 hover:border-violet-300"
                    }`}
                  >
                    {selected ? "✓ " : ""}
                    {b}
                  </button>
                );
              })}
            </div>
          )}

          {targetType === "role" && (
            <div className="flex flex-wrap gap-2 pt-1">
              {ROLE_CHOICES.map((r) => {
                const selected = targetRoles.includes(r.value);
                return (
                  <button
                    key={r.value}
                    type="button"
                    onClick={() => toggleItem(targetRoles, r.value, setTargetRoles)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                      selected
                        ? "bg-violet-700 text-white"
                        : "bg-white text-slate-700 border border-slate-200 hover:border-violet-300"
                    }`}
                  >
                    {selected ? "✓ " : ""}
                    {r.label}
                  </button>
                );
              })}
            </div>
          )}

          {targetType === "users" && (
            <div className="space-y-2 pt-1">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Cari nama, bidang, jabatan, atau NPM..."
                  className="w-full rounded-xl border border-slate-200 bg-white/90 py-2 pl-8 pr-3 text-xs text-slate-900 focus:border-violet-500 focus:outline-none"
                />
              </div>
              <div className="max-h-48 overflow-y-auto rounded-xl border border-white bg-white/75 p-2 space-y-1">
                {filteredPengurus.map((p) => {
                  const checked = targetUserIds.includes(p.id);
                  return (
                    <label
                      key={p.id}
                      className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-xs transition ${
                        checked ? "bg-violet-100/80 text-violet-950" : "hover:bg-white"
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            toggleItem(targetUserIds, p.id, setTargetUserIds)
                          }
                          className="h-3.5 w-3.5 rounded accent-violet-600"
                        />
                        <span className="truncate font-semibold">{p.nama}</span>
                      </span>
                      <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 font-mono text-[10px] text-slate-600">
                        {p.bidang}
                      </span>
                    </label>
                  );
                })}
                {filteredPengurus.length === 0 && (
                  <p className="py-3 text-center text-xs text-slate-500">
                    Tidak ada pengurus yang cocok.
                  </p>
                )}
              </div>
              {targetUserIds.length > 0 && (
                <div className="flex items-center justify-between text-[11px] text-violet-800">
                  <span>{targetUserIds.length} pengguna dipilih</span>
                  <button
                    type="button"
                    onClick={() => setTargetUserIds([])}
                    className="font-semibold text-rose-600 hover:underline"
                  >
                    Reset Pilihan
                  </button>
                </div>
              )}
            </div>
          )}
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
              placeholder="Contoh: Rapat Koordinasi Bidang PSDM Besok Pukul 16.00"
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
            placeholder="/portal atau https://..."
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
            Kirim juga sebagai Push Notification ke perangkat penerima yang sudah aktif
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
            {sending ? "Mengirim..." : "Kirim Notifikasi"}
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
                    <span className="rounded-full bg-fuchsia-100 px-2.5 py-0.5 text-[10px] font-bold text-fuchsia-800">
                      {item.targetLabel || "Semua Pengurus"}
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
                    Target Link: <span className="font-mono">{item.url}</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(item)}
                  aria-label="Hapus notifikasi permanen"
                  title="Hapus permanen untuk semua user"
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
