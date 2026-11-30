"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  Monitor,
  RefreshCw,
  Search,
  Smartphone,
  Clock,
  Globe,
  Users,
} from "lucide-react";

interface ActiveUserItem {
  userId: string;
  nama: string;
  npm: string;
  role: string;
  bidang: string;
  jabatan: string;
  avatarUrl: string;
  path: string;
  platform: "android" | "ios" | "desktop" | "other";
  lastSeenAt: string;
  status: "online" | "recent" | "today";
}

interface PresenceSummary {
  online: number;
  recent: number;
  today: number;
}

function formatAgo(iso: string): string {
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return "-";
  const sec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (sec < 30) return "Baru saja";
  if (sec < 60) return `${sec} detik lalu`;
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min} menit lalu`;
  const hr = Math.floor(min / 60);
  return `${hr} jam lalu`;
}

export function ActiveUsersPanel() {
  const [users, setUsers] = useState<ActiveUserItem[]>([]);
  const [summary, setSummary] = useState<PresenceSummary>({
    online: 0,
    recent: 0,
    today: 0,
  });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "online" | "recent">("all");

  const fetchActive = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/presence", { cache: "no-store" });
      if (!res.ok) return;
      const json = await res.json();
      if (Array.isArray(json.users)) setUsers(json.users);
      if (json.summary) setSummary(json.summary);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchActive();
    // Gentle 30s auto-refresh ONLY while this Superadmin panel is open
    const id = window.setInterval(fetchActive, 30_000);
    return () => window.clearInterval(id);
  }, [fetchActive]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (filter === "online" && u.status !== "online") return false;
      if (filter === "recent" && u.status === "today") return false;
      if (!q) return true;
      return (
        u.nama.toLowerCase().includes(q) ||
        u.bidang.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q) ||
        u.path.toLowerCase().includes(q)
      );
    });
  }, [filter, search, users]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-extrabold text-slate-900">
            Pantauan Pengguna Aktif (Khusus Superadmin)
          </h3>
          <p className="text-xs text-slate-600">
            Menggunakan heartbeat ringan (interval 60 detik, terpisah dari database utama) sehingga aman untuk server gratis.
          </p>
        </div>
        <button
          type="button"
          onClick={fetchActive}
          disabled={loading}
          className="liquid-glass inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold text-slate-700 hover:text-violet-800"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Segarkan
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="liquid-glass rounded-2xl p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
            Sedang Online (≤ 3 menit)
          </div>
          <p className="mt-1.5 text-2xl font-extrabold text-slate-900">
            {summary.online}
          </p>
        </div>
        <div className="liquid-glass rounded-2xl p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-700">
            <Clock className="h-4 w-4 text-amber-500" />
            Baru Saja Aktif (3–15 menit)
          </div>
          <p className="mt-1.5 text-2xl font-extrabold text-slate-900">
            {summary.recent}
          </p>
        </div>
        <div className="liquid-glass rounded-2xl p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-violet-700">
            <Users className="h-4 w-4 text-violet-600" />
            Aktif 24 Jam Terakhir
          </div>
          <p className="mt-1.5 text-2xl font-extrabold text-slate-900">
            {summary.today}
          </p>
        </div>
      </div>

      {/* Filter & Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {[
            { value: "all" as const, label: `Semua (${users.length})` },
            { value: "online" as const, label: `Online (${summary.online})` },
            {
              value: "recent" as const,
              label: `≤ 15 Menit (${summary.online + summary.recent})`,
            },
          ].map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setFilter(opt.value)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                filter === opt.value
                  ? "bg-violet-600 text-white"
                  : "liquid-glass text-slate-700 hover:text-violet-800"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama, bidang, halaman..."
            className="w-full rounded-full border border-white/80 bg-white/80 py-1.5 pl-8 pr-3 text-xs text-slate-900 focus:border-violet-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Active Users List */}
      {filtered.length === 0 ? (
        <div className="liquid-glass rounded-3xl p-10 text-center">
          <Activity className="mx-auto h-8 w-8 text-violet-400" />
          <p className="mt-3 text-sm font-bold text-slate-800">
            Belum ada pengguna yang cocok dengan filter ini
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Pengguna yang sudah login akan muncul otomatis di sini saat membuka website.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {filtered.map((u) => (
            <div
              key={u.userId}
              className="liquid-glass flex items-center justify-between gap-3 rounded-2xl p-4"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="relative shrink-0">
                  {u.avatarUrl ? (
                    <img
                      src={u.avatarUrl}
                      alt={u.nama}
                      className="h-10 w-10 rounded-full object-cover ring-2 ring-white"
                    />
                  ) : (
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-violet-100 text-xs font-extrabold text-violet-700 ring-2 ring-white">
                      {u.nama.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <span
                    className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full ring-2 ring-white ${
                      u.status === "online"
                        ? "bg-emerald-500"
                        : u.status === "recent"
                        ? "bg-amber-400"
                        : "bg-slate-400"
                    }`}
                  />
                </div>

                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-slate-900">
                    {u.nama}
                  </p>
                  <p className="truncate text-[11px] text-slate-600">
                    {u.bidang} · {u.jabatan}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5 font-mono text-[10px] text-slate-500">
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/80 px-2 py-0.5">
                      <Globe className="h-2.5 w-2.5 text-violet-600" />
                      {u.path}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/80 px-2 py-0.5 uppercase">
                      {u.platform === "desktop" ? (
                        <Monitor className="h-2.5 w-2.5" />
                      ) : (
                        <Smartphone className="h-2.5 w-2.5" />
                      )}
                      {u.platform}
                    </span>
                  </div>
                </div>
              </div>

              <div className="shrink-0 text-right">
                <span
                  className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                    u.status === "online"
                      ? "bg-emerald-100 text-emerald-800"
                      : u.status === "recent"
                      ? "bg-amber-100 text-amber-800"
                      : "bg-slate-200 text-slate-700"
                  }`}
                >
                  {u.status === "online"
                    ? "Online"
                    : u.status === "recent"
                    ? "Baru Aktif"
                    : "Hari Ini"}
                </span>
                <p className="mt-1 font-mono text-[10px] text-slate-500">
                  {formatAgo(u.lastSeenAt)}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
