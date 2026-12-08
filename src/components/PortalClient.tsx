"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import dynamic from "next/dynamic";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Database,
  Download,
  History,
  KeyRound,
  Lock,
  LogOut,
  Maximize2,
  Plus,
  QrCode,
  ScanLine,
  Search,
  ShieldCheck,
  Trash2,
  Unlock,
  UserCircle2,
  UserPlus,
  Users,
  X,
  FileEdit,
  RotateCcw,
  BarChart3,
  FileSpreadsheet,
  Briefcase,
  EyeOff,
  BellRing,
  Activity,
  PenTool,
  ChevronDown,
} from "lucide-react";
import type {
  AttendanceEntry,
  AttendanceScope,
  AttendanceSession,
  AttendanceStatus,
  BidangCode,
  SafePengurus,
  UserRole,
} from "@/lib/db";
import {
  DEFAULT_SITE_VISIBILITY,
  type SiteVisibilityConfig,
} from "@/data/visibility";
import { DEFAULT_HERO_MEDIA, type HeroMediaConfig } from "@/data/heroMedia";
import type { SiteNotification } from "@/data/notifications";
import type { NewsArticle } from "@/data/news";
import type { Program } from "@/data/programs";
import type { GalleryItem } from "@/data/gallery";
import type { PublicAspiration } from "@/data/aspirations";
import type {
  AgendaEvent,
  ArchiveDocument,
  CertificateRecord,
  FinanceRecord,
  KasPayment,
  MerchItem,
  ProgramRegistration,
} from "@/data/extras";
import { MacWindowHeader } from "@/components/MacWindowHeader";
import { LinearBarcodeVisual } from "@/components/LinearBarcodeVisual";
import { LiquidSegmentedControl } from "@/components/LiquidSegmentedControl";
import { useMacDialog } from "@/components/MacDialogProvider";
import { SignaturePadModal } from "@/components/SignaturePadModal";
import { SmartImage } from "@/components/SmartImage";
import {
  exportPeriodRecapXlsx,
  exportSessionAttendanceXlsx,
} from "@/lib/exportExcel";

const QrScannerBox = dynamic(
  () => import("@/components/QrScannerBox").then((m) => m.QrScannerBox),
  {
    ssr: false,
    loading: () => (
      <div className="rounded-2xl liquid-glass-subtle p-6 text-center text-xs text-slate-500">
        Memuat modul scanner kamera...
      </div>
    ),
  }
);

const ProfileSettingsPanel = dynamic(
  () =>
    import("@/components/ProfileSettingsPanel").then(
      (m) => m.ProfileSettingsPanel
    ),
  {
    ssr: false,
    loading: () => (
      <div className="rounded-2xl liquid-glass-subtle p-8 text-center text-xs text-slate-500">
        Memuat pengaturan profil...
      </div>
    ),
  }
);

const CmsManagerPanel = dynamic(
  () => import("@/components/CmsManagerPanel").then((m) => m.CmsManagerPanel),
  {
    ssr: false,
    loading: () => (
      <div className="rounded-2xl liquid-glass-subtle p-8 text-center text-xs text-slate-500">
        Memuat editor konten CMS...
      </div>
    ),
  }
);

const PortalOrgPanel = dynamic(
  () => import("@/components/PortalOrgPanel").then((m) => m.PortalOrgPanel),
  {
    ssr: false,
    loading: () => (
      <div className="rounded-2xl liquid-glass-subtle p-8 text-center text-xs text-slate-500">
        Memuat panel operasional organisasi...
      </div>
    ),
  }
);

const VisibilityControlPanel = dynamic(
  () =>
    import("@/components/VisibilityControlPanel").then(
      (m) => m.VisibilityControlPanel
    ),
  {
    ssr: false,
    loading: () => (
      <div className="rounded-2xl liquid-glass-subtle p-8 text-center text-xs text-slate-500">
        Memuat kontrol visibilitas website...
      </div>
    ),
  }
);

const NotificationManagerPanel = dynamic(
  () =>
    import("@/components/NotificationManagerPanel").then(
      (m) => m.NotificationManagerPanel
    ),
  {
    ssr: false,
    loading: () => (
      <div className="rounded-2xl liquid-glass-subtle p-8 text-center text-xs text-slate-500">
        Memuat panel broadcast notifikasi...
      </div>
    ),
  }
);

const ActiveUsersPanel = dynamic(
  () =>
    import("@/components/ActiveUsersPanel").then((m) => m.ActiveUsersPanel),
  {
    ssr: false,
    loading: () => (
      <div className="rounded-2xl liquid-glass-subtle p-8 text-center text-xs text-slate-500">
        Memuat pantauan pengguna aktif...
      </div>
    ),
  }
);

interface PortalClientProps {
  currentUser: SafePengurus;
  initialPengurus: SafePengurus[];
  initialSessions: AttendanceSession[];
  initialEntries: AttendanceEntry[];
  initialNews: NewsArticle[];
  initialPrograms: Program[];
  initialGallery: GalleryItem[];
  initialAspirations: PublicAspiration[];
  initialRegistrations?: ProgramRegistration[];
  initialFinanceLogs?: FinanceRecord[];
  initialKasPayments?: KasPayment[];
  initialDocuments?: ArchiveDocument[];
  initialAgendas?: AgendaEvent[];
  initialMerch?: MerchItem[];
  initialCertificates?: CertificateRecord[];
  initialVisibility?: SiteVisibilityConfig;
  initialHeroMedia?: HeroMediaConfig;
  initialNotifications?: SiteNotification[];
  initialSubscriberStats?: {
    total: number;
    android: number;
    ios: number;
    desktop: number;
  };
}

type PortalTab =
  | "absensi"
  | "login-qr"
  | "pengurus"
  | "org"
  | "notifikasi"
  | "aktif"
  | "cms"
  | "visibilitas"
  | "profil"
  | "riwayat";

const BIDANG_OPTIONS: BidangCode[] = [
  "BPH",
  "PSDM",
  "BKS",
  "HUMAS",
  "BEKRAF",
  "MEDINKOM",
  "CALON",
];

const ALL_STATUSES: AttendanceStatus[] = [
  "Hadir",
  "Terlambat",
  "Izin",
  "Sakit",
  "Dispensasi",
  "Alpa",
];

const STATUS_META: Record<
  AttendanceStatus,
  { badge: string; desc: string }
> = {
  Hadir: {
    badge: "bg-emerald-100 text-emerald-800 border border-emerald-200",
    desc: "Hadir tepat waktu sebelum batas keterlambatan",
  },
  Terlambat: {
    badge: "bg-amber-100 text-amber-800 border border-amber-200",
    desc: "Hadir melewati jam batas toleransi (dihitung otomatis)",
  },
  Izin: {
    badge: "bg-sky-100 text-sky-800 border border-sky-200",
    desc: "Tidak hadir dengan pemberitahuan resmi",
  },
  Sakit: {
    badge: "bg-indigo-100 text-indigo-800 border border-indigo-200",
    desc: "Tidak hadir karena kondisi kesehatan",
  },
  Dispensasi: {
    badge: "bg-violet-100 text-violet-800 border border-violet-200",
    desc: "Tugas akademik, kuliah, atau delegasi resmi kampus",
  },
  Alpa: {
    badge: "bg-rose-100 text-rose-800 border border-rose-200",
    desc: "Tidak hadir tanpa keterangan",
  },
};

const ROLE_LABELS: Record<UserRole, { label: string; desc: string; style: string }> = {
  superadmin: {
    label: "Superadmin",
    desc: "Ketua / Wakil / Sekretaris / Pengelola Website",
    style: "bg-gradient-to-r from-violet-700 to-purple-800 text-white",
  },
  admin: {
    label: "Admin Pelaksana",
    desc: "Ketua Bidang / Ketua & Sekretaris Pelaksana",
    style: "bg-violet-100 text-violet-900 border border-violet-200",
  },
  user: {
    label: "User (Pengurus/Panitia)",
    desc: "Scan Barcode Presensi & Riwayat Kehadiran",
    style: "bg-white/80 text-slate-700 border border-slate-200",
  },
  calon_pengurus: {
    label: "Calon Pengurus",
    desc: "Mahasiswa Baru / Kader — Akses Login, Absensi & Edit Profil",
    style: "bg-emerald-100 text-emerald-900 border border-emerald-200",
  },
};

interface RotatingQrState {
  code: string;
  payload: string;
  qrDataUrl: string;
  secondsRemaining: number;
  title?: string;
}

function downloadCsv(filename: string, headers: string[], rows: string[][]) {
  const escapeCell = (cell: string) => `"${String(cell ?? "").replace(/"/g, '""')}"`;
  const csv = [
    headers.map(escapeCell).join(","),
    ...rows.map((r) => r.map(escapeCell).join(",")),
  ].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function PortalClient({
  currentUser: initialUser,
  initialPengurus = [],
  initialSessions = [],
  initialEntries = [],
  initialNews = [],
  initialPrograms = [],
  initialGallery = [],
  initialAspirations = [],
  initialRegistrations = [],
  initialFinanceLogs = [],
  initialKasPayments = [],
  initialDocuments = [],
  initialAgendas = [],
  initialMerch = [],
  initialCertificates = [],
  initialVisibility = DEFAULT_SITE_VISIBILITY,
  initialHeroMedia = DEFAULT_HERO_MEDIA,
  initialNotifications = [],
  initialSubscriberStats = { total: 0, android: 0, ios: 0, desktop: 0 },
}: PortalClientProps) {
  const { confirmAction, notify } = useMacDialog();
  const [currentUser, setCurrentUser] = useState<SafePengurus>(initialUser);
  const [tab, setTab] = useState<PortalTab>("absensi");

  const [pengurusList, setPengurusList] = useState<SafePengurus[]>(initialPengurus);
  const [sessions, setSessions] = useState<AttendanceSession[]>(initialSessions);
  const [entries, setEntries] = useState<AttendanceEntry[]>(initialEntries);

  const [selectedSessionId, setSelectedSessionId] = useState<string>(
    initialSessions[0]?.id ?? ""
  );
  const [sessionTimeFilter, setSessionTimeFilter] = useState<
    "all" | "upcoming" | "past"
  >("all");
  const [sessionTypeFilter, setSessionTypeFilter] = useState<
    "SEMUA" | AttendanceSession["type"]
  >("SEMUA");
  const [sessionBidangFilter, setSessionBidangFilter] = useState<
    "SEMUA_BIDANG" | AttendanceScope
  >("SEMUA_BIDANG");
  const [sessionSearch, setSessionSearch] = useState("");
  const [sessionSortBy, setSessionSortBy] = useState<
    "date_desc" | "date_asc" | "nearest" | "title_asc" | "count_desc"
  >("date_desc");
  const [statusFilter, setStatusFilter] = useState<"SEMUA" | AttendanceStatus>("SEMUA");
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  // Live 30s Attendance QR (Admin / Superadmin)
  const [attQr, setAttQr] = useState<RotatingQrState | null>(null);
  const [attCountdown, setAttCountdown] = useState<number>(30);
  const [projectorOpen, setProjectorOpen] = useState<boolean>(false);

  // Live 30s Login QR Card
  const [loginQrUserId, setLoginQrUserId] = useState<string>(currentUser.id);
  const [loginQr, setLoginQr] = useState<RotatingQrState | null>(null);
  const [loginCountdown, setLoginCountdown] = useState<number>(30);

  // Self Check-In / Scanner State
  const [checkCode, setCheckCode] = useState("");
  const [checkStatus, setCheckStatus] = useState<AttendanceStatus>("Hadir");
  const [checkNote, setCheckNote] = useState("");
  const [showScanner, setShowScanner] = useState(false);
  const [checkInReceipt, setCheckInReceipt] = useState<{
    entry: AttendanceEntry;
    sessionTitle: string;
    sessionDate: string;
    sessionLocation: string;
  } | null>(null);

  // Admin Create Session Form
  const [showNewSession, setShowNewSession] = useState(false);
  const [newSesTitle, setNewSesTitle] = useState("");
  const [newSesType, setNewSesType] = useState<AttendanceSession["type"]>("Proker");
  const [newSesBidang, setNewSesBidang] = useState<AttendanceScope>("PENGURUS");
  const [newSesDate, setNewSesDate] = useState("");
  const [newSesStart, setNewSesStart] = useState("09:00");
  const [newSesLateAfter, setNewSesLateAfter] = useState("09:15");
  const [newSesEnd, setNewSesEnd] = useState("12:00");
  const [newSesLoc, setNewSesLoc] = useState("Student Center Lt. 3 USB YPKP Bandung");
  const [newSesSendNotif, setNewSesSendNotif] = useState(true);
  const [newSesRequireSignature, setNewSesRequireSignature] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [pendingSignatureCheckIn, setPendingSignatureCheckIn] = useState<{
    sessionId: string;
    sessionTitle: string;
    signatureGrant: string;
    status: AttendanceStatus;
    note: string;
  } | null>(null);

  useEffect(() => {
    setNewSesDate((prev) => prev || new Date().toISOString().slice(0, 10));
  }, []);

  // Admin Manual Mark Attendance
  const [manualUserId, setManualUserId] = useState(initialPengurus[0]?.id ?? "");
  const [manualStatus, setManualStatus] = useState<AttendanceStatus>("Hadir");
  const [manualNote, setManualNote] = useState("");

  // Database Pengurus Filter & Add Form (Superadmin)
  const [pengurusView, setPengurusView] = useState<"list" | "recap">("list");
  const [pengurusSearch, setPengurusSearch] = useState("");
  const [pengurusBidangFilter, setPengurusBidangFilter] = useState<string>("SEMUA");
  const [showAddPengurus, setShowAddPengurus] = useState(false);
  const [pNpm, setPNpm] = useState("");
  const [pNpp, setPNpp] = useState("");
  const [pNama, setPNama] = useState("");
  const [pEmail, setPEmail] = useState("");
  const [pBidang, setPBidang] = useState<BidangCode>("PSDM");
  const [pSubBidang, setPSubBidang] = useState("");
  const [pJabatan, setPJabatan] = useState("");
  const [pAngkatan, setPAngkatan] = useState("2025");
  const [pNoHp, setPNoHp] = useState("");
  const [pRole, setPRole] = useState<UserRole>("user");
  const [pPassword, setPPassword] = useState("hmsi2026");

  const isSuperadmin = currentUser.role === "superadmin";
  const isAdminOrAbove = currentUser.role === "superadmin" || currentUser.role === "admin";
  const isCalonPengurus = currentUser.role === "calon_pengurus";

  const showNotice = useCallback(
    (type: "ok" | "err", text: string) => {
      setToast({ type, text });
      notify({
        title: type === "ok" ? "HMSI Portal" : "Perhatian",
        message: text,
        tone: type === "ok" ? "success" : "error",
      });
      setTimeout(() => setToast(null), 5000);
    },
    [notify]
  );

  const getSessionStartMs = useCallback((s: AttendanceSession) => {
    const start = s.startTime || "00:00";
    const parsed = new Date(`${s.date}T${start}:00+07:00`).getTime();
    return Number.isNaN(parsed) ? 0 : parsed;
  }, []);

  const isSessionPast = useCallback((s: AttendanceSession) => {
    if (s.isOpen) return false;
    const end = s.endTime || "23:59";
    const endMs = new Date(`${s.date}T${end}:00+07:00`).getTime();
    if (Number.isNaN(endMs)) return false;
    return endMs < Date.now();
  }, []);

  const upcomingSessions = useMemo(
    () =>
      sessions
        .filter((s) => !isSessionPast(s))
        .sort((a, b) => getSessionStartMs(a) - getSessionStartMs(b)),
    [sessions, isSessionPast, getSessionStartMs]
  );

  const pastSessions = useMemo(
    () =>
      sessions
        .filter((s) => isSessionPast(s))
        .sort((a, b) => getSessionStartMs(b) - getSessionStartMs(a)),
    [sessions, isSessionPast, getSessionStartMs]
  );

  const filteredSessions = useMemo(() => {
    const base =
      sessionTimeFilter === "upcoming"
        ? upcomingSessions
        : sessionTimeFilter === "past"
        ? pastSessions
        : sessions;

    const q = sessionSearch.trim().toLowerCase();
    const filtered = base.filter((s) => {
      if (sessionTypeFilter !== "SEMUA" && s.type !== sessionTypeFilter) return false;
      if (sessionBidangFilter !== "SEMUA_BIDANG" && s.bidang !== sessionBidangFilter) {
        return false;
      }
      if (q) {
        const hay = `${s.title} ${s.location} ${s.type} ${s.bidang} ${s.date}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const entryCountBySession = new Map<string, number>();
    for (const e of entries) {
      entryCountBySession.set(e.sessionId, (entryCountBySession.get(e.sessionId) || 0) + 1);
    }

    const nowMs = Date.now();
    return [...filtered].sort((a, b) => {
      if (sessionSortBy === "date_asc") {
        return getSessionStartMs(a) - getSessionStartMs(b);
      }
      if (sessionSortBy === "nearest") {
        return (
          Math.abs(getSessionStartMs(a) - nowMs) -
          Math.abs(getSessionStartMs(b) - nowMs)
        );
      }
      if (sessionSortBy === "title_asc") {
        return a.title.localeCompare(b.title, "id");
      }
      if (sessionSortBy === "count_desc") {
        return (
          (entryCountBySession.get(b.id) || 0) -
          (entryCountBySession.get(a.id) || 0)
        );
      }
      // default: date_desc
      return getSessionStartMs(b) - getSessionStartMs(a);
    });
  }, [
    sessionTimeFilter,
    upcomingSessions,
    pastSessions,
    sessions,
    sessionTypeFilter,
    sessionBidangFilter,
    sessionSearch,
    sessionSortBy,
    entries,
    getSessionStartMs,
  ]);

  const selectedSession = useMemo(
    () =>
      filteredSessions.find((s) => s.id === selectedSessionId) ??
      filteredSessions[0] ??
      null,
    [filteredSessions, selectedSessionId]
  );

  // Fetch & auto-rotate Attendance Barcode every 30 seconds for Admin/Superadmin
  const fetchAttendanceQr = useCallback(async (sessionId: string) => {
    try {
      const res = await fetch(`/api/absensi/${sessionId}/qr`, { cache: "no-store" });
      if (!res.ok) return;
      const json = await res.json();
      setAttQr({
        code: json.code,
        payload: json.payload,
        qrDataUrl: json.qrDataUrl,
        secondsRemaining: json.secondsRemaining,
        title: json.title,
      });
      setAttCountdown(json.secondsRemaining);
    } catch {
      // ignore transient network errors
    }
  }, []);

  useEffect(() => {
    if (!isAdminOrAbove || !selectedSession || !selectedSession.isOpen) {
      setAttQr(null);
      return;
    }

    fetchAttendanceQr(selectedSession.id);

    const ticker = setInterval(() => {
      const remaining = 30 - Math.floor((Date.now() / 1000) % 30);
      setAttCountdown(remaining);
      if (remaining === 30) {
        fetchAttendanceQr(selectedSession.id);
      }
    }, 1000);

    return () => clearInterval(ticker);
  }, [isAdminOrAbove, selectedSession, fetchAttendanceQr]);

  // Fetch & auto-rotate Login Barcode every 30 seconds on Login QR tab
  const fetchLoginQr = useCallback(async (uid: string) => {
    try {
      const res = await fetch(`/api/auth/qr?userId=${encodeURIComponent(uid)}`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const json = await res.json();
      setLoginQr({
        code: json.code,
        payload: json.payload,
        qrDataUrl: json.qrDataUrl,
        secondsRemaining: json.secondsRemaining,
        title: json.user?.nama,
      });
      setLoginCountdown(json.secondsRemaining);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (tab !== "login-qr") return;

    fetchLoginQr(loginQrUserId);
    const ticker = setInterval(() => {
      const remaining = 30 - Math.floor((Date.now() / 1000) % 30);
      setLoginCountdown(remaining);
      if (remaining === 30) {
        fetchLoginQr(loginQrUserId);
      }
    }, 1000);

    return () => clearInterval(ticker);
  }, [tab, loginQrUserId, fetchLoginQr]);

  const selectedSessionEntries = useMemo(() => {
    if (!selectedSession) return [];
    const recorded = entries.filter((e) => e.sessionId === selectedSession.id);
    const recordedIds = new Set(recorded.map((e) => e.userId));

    // Setiap pengurus aktif yang belum mengisi presensi otomatis dihitung/ditampilkan sebagai Tidak Hadir (Alpa)
    const missingEntries: AttendanceEntry[] = pengurusList
      .filter(
        (p) =>
          p.statusAktif === "Aktif" &&
          (selectedSession.bidang === "SEMUA" || p.bidang === selectedSession.bidang) &&
          !recordedIds.has(p.id)
      )
      .map((p) => ({
        id: `virtual-alpa-${selectedSession.id}-${p.id}`,
        sessionId: selectedSession.id,
        userId: p.id,
        npm: p.npm,
        npp: p.npp,
        nama: p.nama,
        bidang: p.bidang,
        jabatan: p.jabatan,
        status: "Alpa" as AttendanceStatus,
        lateMinutes: 0,
        note: selectedSession.isOpen
          ? "Belum mengisi presensi (otomatis Tidak Hadir jika tidak diisi)"
          : "Tidak mengisi presensi (Tidak Hadir)",
        method: "Manual Admin" as const,
        checkedInAt: "",
        verifiedBy: "Otomatis",
      }));

    return [...recorded, ...missingEntries];
  }, [entries, selectedSession, pengurusList]);

  const filteredSessionEntries = useMemo(() => {
    if (statusFilter === "SEMUA") return selectedSessionEntries;
    return selectedSessionEntries.filter((e) => e.status === statusFilter);
  }, [selectedSessionEntries, statusFilter]);

  const sessionStats = useMemo(() => {
    const counts: Record<AttendanceStatus, number> = {
      Hadir: 0,
      Terlambat: 0,
      Izin: 0,
      Sakit: 0,
      Dispensasi: 0,
      Alpa: 0,
    };
    for (const e of selectedSessionEntries) {
      if (counts[e.status] !== undefined) counts[e.status]++;
    }
    const targetPool = selectedSession
      ? pengurusList.filter(
          (p) =>
            p.statusAktif === "Aktif" &&
            (selectedSession.bidang === "SEMUA" || p.bidang === selectedSession.bidang)
        ).length
      : 0;
    const recordedCount = selectedSession
      ? entries.filter((e) => e.sessionId === selectedSession.id).length
      : 0;
    const belumAbsen = Math.max(0, targetPool - recordedCount);
    return { counts, targetPool, belumAbsen };
  }, [selectedSession, selectedSessionEntries, entries, pengurusList]);

  const myEntries = useMemo(() => {
    const recorded = entries.filter((e) => e.userId === currentUser.id);
    const recordedSessionIds = new Set(recorded.map((e) => e.sessionId));
    const missedClosed: AttendanceEntry[] = sessions
      .filter(
        (s) =>
          !s.isOpen &&
          (s.bidang === "SEMUA" || s.bidang === currentUser.bidang) &&
          !recordedSessionIds.has(s.id)
      )
      .map((s) => ({
        id: `my-alpa-${s.id}`,
        sessionId: s.id,
        userId: currentUser.id,
        npm: currentUser.npm,
        npp: currentUser.npp,
        nama: currentUser.nama,
        bidang: currentUser.bidang,
        jabatan: currentUser.jabatan,
        status: "Alpa" as AttendanceStatus,
        lateMinutes: 0,
        note: "Tidak mengisi presensi (Tidak Hadir)",
        method: "Manual Admin" as const,
        checkedInAt: "",
        verifiedBy: "Otomatis",
      }));
    return [...recorded, ...missedClosed];
  }, [entries, sessions, currentUser]);

  const filteredPengurus = useMemo(() => {
    const q = pengurusSearch.trim().toLowerCase();
    return pengurusList.filter((p) => {
      const matchBidang =
        pengurusBidangFilter === "SEMUA" || p.bidang === pengurusBidangFilter;
      const matchQ =
        !q ||
        p.nama.toLowerCase().includes(q) ||
        p.npm.toLowerCase().includes(q) ||
        p.npp.toLowerCase().includes(q) ||
        p.jabatan.toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q);
      return matchBidang && matchQ;
    });
  }, [pengurusList, pengurusSearch, pengurusBidangFilter]);

  const handleLogout = async () => {
    const ok = await confirmAction({
      title: "Keluar dari Portal HMSI?",
      message: "Sesi aktif kamu akan ditutup. Kamu dapat masuk kembali kapan saja lewat halaman Login.",
      confirmLabel: "Ya, Logout",
      cancelLabel: "Batal",
      tone: "warning",
    });
    if (!ok) return;
    await fetch("/api/auth/logout", { method: "POST", cache: "no-store" });
    window.dispatchEvent(new Event("hmsi-auth-change"));
    notify({
      title: "Logout Berhasil",
      message: "Sampai jumpa kembali di Portal HMSI.",
      tone: "info",
    });
    window.location.replace("/login");
  };

  const submitCheckIn = async (opts: {
    qrPayload?: string;
    tokenCode?: string;
    sessionId?: string;
    status: AttendanceStatus;
    note: string;
    signatureGrant?: string;
    signatureDataUrl?: string;
  }) => {
    setBusy(true);
    try {
      const res = await fetch("/api/absensi/checkin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(opts),
      });
      const json = await res.json();

      if (res.status === 428 && json?.requireSignature) {
        setShowScanner(false);
        setPendingSignatureCheckIn({
          sessionId: String(json.sessionId || opts.sessionId || ""),
          sessionTitle: String(
            json.sessionTitle || selectedSession?.title || "Kegiatan HMSI"
          ),
          signatureGrant: String(json.signatureGrant || ""),
          status: opts.status,
          note: opts.note,
        });
        return;
      }

      if (!res.ok) throw new Error(json.error || "Gagal mencatat presensi.");

      const saved = json.entry as AttendanceEntry;
      const matchedSession = json.session as AttendanceSession | undefined;
      setEntries((prev) => [saved, ...prev.filter((item) => item.id !== saved.id)]);
      if (matchedSession?.id) setSelectedSessionId(matchedSession.id);
      setCheckNote("");
      setCheckCode("");
      setShowScanner(false);
      setPendingSignatureCheckIn(null);

      const lateSuffix =
        saved.lateMinutes > 0 ? ` (Terlambat ${saved.lateMinutes} menit)` : "";
      setCheckInReceipt({
        entry: saved,
        sessionTitle: matchedSession?.title || selectedSession?.title || "Kegiatan HMSI",
        sessionDate: matchedSession?.date || selectedSession?.date || "",
        sessionLocation: matchedSession?.location || selectedSession?.location || "",
      });
      showNotice(
        "ok",
        `Presensi tercatat: ${saved.status}${lateSuffix} · Catatan: ${saved.note}`
      );
    } catch (err) {
      showNotice("err", err instanceof Error ? err.message : "Gagal check-in.");
    } finally {
      setBusy(false);
    }
  };

  const handleManualCodeCheckIn = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitCheckIn({
      sessionId: checkCode.trim() ? undefined : selectedSession?.id,
      tokenCode: checkCode.trim(),
      status: checkStatus,
      note: checkNote,
    });
  };

  const handleCreateSession = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await confirmAction({
      title: "Buat & Buka Sesi Absensi?",
      message: `Sesi "${newSesTitle}" akan langsung dibuka dengan Barcode rotasi 30 detik${
        newSesRequireSignature ? " + Wajib Tanda Tangan Digital" : ""
      } dan batas terlambat ${newSesLateAfter} WIB.`,
      confirmLabel: "Buat Sesi",
      tone: "purple",
    });
    if (!ok) return;
    setBusy(true);
    try {
      const res = await fetch("/api/absensi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newSesTitle,
          type: newSesType,
          bidang: newSesBidang,
          date: newSesDate,
          startTime: newSesStart,
          lateAfter: newSesLateAfter,
          endTime: newSesEnd,
          location: newSesLoc,
          sendNotification: newSesSendNotif,
          requireSignature: newSesRequireSignature,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal membuat sesi.");

      const created = json.session as AttendanceSession;
      setSessions((prev) => [created, ...prev]);
      setSelectedSessionId(created.id);
      setNewSesTitle("");
      setShowNewSession(false);

      const nr = json.notificationResult;
      if (nr?.triggered) {
        window.dispatchEvent(new Event("hmsi-notifications-refresh"));
        showNotice(
          "ok",
          `Sesi "${created.title}" dibuka! Notifikasi otomatis dikirim ke ${nr.targetLabel} (Push: ${nr.pushSent}/${nr.pushTotal} perangkat).`
        );
      } else {
        showNotice(
          "ok",
          `Sesi "${created.title}" dibuka! Barcode 30 detik aktif otomatis.`
        );
      }
    } catch (err) {
      showNotice("err", err instanceof Error ? err.message : "Gagal membuat sesi.");
    } finally {
      setBusy(false);
    }
  };

  const handleToggleSignatureMode = async (session: AttendanceSession) => {
    setBusy(true);
    try {
      const nextVal = !session.requireSignature;
      const res = await fetch(`/api/absensi/${encodeURIComponent(session.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requireSignature: nextVal }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal mengubah mode tanda tangan.");
      const updated = json.session as AttendanceSession;
      setSessions((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
      showNotice(
        "ok",
        nextVal
          ? `Mode Tanda Tangan Digital diaktifkan untuk "${updated.title}".`
          : `Mode Tanda Tangan Digital dinonaktifkan untuk "${updated.title}".`
      );
    } catch (err) {
      showNotice(
        "err",
        err instanceof Error ? err.message : "Gagal mengubah mode tanda tangan."
      );
    } finally {
      setBusy(false);
    }
  };

  const handleToggleSession = async (session: AttendanceSession) => {
    const ok = await confirmAction({
      title: session.isOpen ? "Tutup Presensi Kegiatan?" : "Buka Kembali Presensi?",
      message: session.isOpen
        ? `Presensi "${session.title}" akan ditutup dan pengurus yang belum mengisi otomatis tercatat Tidak Hadir (Alpa).`
        : `Barcode 30 detik akan kembali aktif untuk "${session.title}".`,
      confirmLabel: session.isOpen ? "Tutup Sesi" : "Buka Sesi",
      tone: "warning",
    });
    if (!ok) return;
    try {
      const res = await fetch(`/api/absensi/${session.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isOpen: !session.isOpen }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setSessions((prev) =>
        prev.map((s) => (s.id === session.id ? (json.session as AttendanceSession) : s))
      );
      if (Array.isArray(json.addedEntries) && json.addedEntries.length > 0) {
        setEntries((prev) => [...(json.addedEntries as AttendanceEntry[]), ...prev]);
      }
      showNotice(
        "ok",
        !session.isOpen
          ? `Presensi "${session.title}" dibuka kembali.`
          : `Presensi "${session.title}" ditutup.${
              json.autoAlpaCount > 0
                ? ` ${json.autoAlpaCount} pengurus yang tidak mengisi otomatis dicatat Tidak Hadir (Alpa).`
                : ""
            }`
      );
    } catch (err) {
      showNotice("err", err instanceof Error ? err.message : "Gagal mengubah sesi.");
    }
  };

  const handleDeleteSession = async (session: AttendanceSession) => {
    const ok = await confirmAction({
      title: "Hapus Sesi Absensi Permanen?",
      message: `Sesi "${session.title}" beserta seluruh riwayat kehadirannya akan dihapus secara permanen.`,
      confirmLabel: "Hapus Permanen",
      tone: "danger",
    });
    if (!ok) return;
    try {
      const res = await fetch(`/api/absensi/${session.id}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      const remaining = sessions.filter((s) => s.id !== session.id);
      setSessions(remaining);
      setEntries((prev) => prev.filter((e) => e.sessionId !== session.id));
      if (selectedSessionId === session.id) {
        setSelectedSessionId(remaining[0]?.id ?? "");
      }
      showNotice("ok", `Sesi "${session.title}" dihapus.`);
    } catch (err) {
      showNotice("err", err instanceof Error ? err.message : "Gagal menghapus sesi.");
    }
  };

  const handleManualMark = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSession || !manualUserId) return;
    setBusy(true);
    try {
      const res = await fetch("/api/absensi/checkin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: selectedSession.id,
          targetUserId: manualUserId,
          status: manualStatus,
          note: manualNote.trim() || `Dicatat oleh ${currentUser.nama}`,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      const saved = json.entry as AttendanceEntry;
      setEntries((prev) => [saved, ...prev.filter((item) => item.id !== saved.id)]);
      setManualNote("");
      showNotice("ok", `Status ${saved.nama} dicatat sebagai ${saved.status}.`);
    } catch (err) {
      showNotice("err", err instanceof Error ? err.message : "Gagal mencatat absensi.");
    } finally {
      setBusy(false);
    }
  };

  const handleMarkAlpaBulk = async () => {
    if (!selectedSession) return;
    const ok = await confirmAction({
      title: "Tandai Belum Absen sebagai Alpa?",
      message: `Sebanyak ${sessionStats.belumAbsen} pengurus yang belum mengisi presensi pada "${selectedSession.title}" akan dicatat sebagai Alpa.`,
      confirmLabel: "Ya, Tandai Alpa",
      tone: "danger",
    });
    if (!ok) return;
    setBusy(true);
    try {
      const res = await fetch("/api/absensi/checkin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "mark_alpa_bulk",
          sessionId: selectedSession.id,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      const added = json.entries as AttendanceEntry[];
      setEntries((prev) => [...added, ...prev]);
      showNotice(
        "ok",
        `${json.addedCount} pengurus yang belum absen ditandai sebagai Alpa.`
      );
    } catch (err) {
      showNotice("err", err instanceof Error ? err.message : "Gagal menandai Alpa.");
    } finally {
      setBusy(false);
    }
  };

  const handleAddPengurus = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await confirmAction({
      title: "Simpan Pengurus Baru?",
      message: `Tambahkan "${pNama}" (${pBidang} · Role ${pRole}) ke dalam Database Pengurus HMSI?`,
      confirmLabel: "Simpan Pengurus",
      tone: "purple",
    });
    if (!ok) return;
    setBusy(true);
    try {
      const res = await fetch("/api/pengurus", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          npm: pNpm || "-",
          npp: pNpp || "-",
          nama: pNama,
          email: pEmail,
          bidang: pBidang,
          subBidang: pSubBidang || "-",
          jabatan: pJabatan || "Pengurus",
          angkatan: pAngkatan,
          noHp: pNoHp || "-",
          role: pRole,
          password: pPassword,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setPengurusList((prev) => [...prev, json.pengurus as SafePengurus]);
      setPNpm("");
      setPNpp("");
      setPNama("");
      setPEmail("");
      setPSubBidang("");
      setPJabatan("");
      setPNoHp("");
      setShowAddPengurus(false);
      showNotice("ok", `Pengurus "${json.pengurus.nama}" berhasil ditambahkan.`);
    } catch (err) {
      showNotice("err", err instanceof Error ? err.message : "Gagal menambah pengurus.");
    } finally {
      setBusy(false);
    }
  };

  const handleChangeRole = async (person: SafePengurus, nextRole: UserRole) => {
    const ok = await confirmAction({
      title: "Ubah Hak Akses Pengurus?",
      message: `Ubah role "${person.nama}" dari ${person.role} menjadi ${nextRole}?`,
      confirmLabel: "Ubah Role",
      tone: "warning",
    });
    if (!ok) return;
    try {
      const res = await fetch(`/api/pengurus/${person.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: nextRole }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setPengurusList((prev) =>
        prev.map((p) => (p.id === person.id ? (json.pengurus as SafePengurus) : p))
      );
      showNotice("ok", `Role ${person.nama} diubah menjadi ${nextRole}.`);
    } catch (err) {
      showNotice("err", err instanceof Error ? err.message : "Gagal mengubah role.");
    }
  };

  const handleResetPassword = async (person: SafePengurus) => {
    const defaultPass =
      person.role === "superadmin"
        ? "superadmin123"
        : person.role === "admin"
        ? "admin123"
        : "hmsi2026";
    const ok = await confirmAction({
      title: "Reset Kata Sandi Pengurus?",
      message: `Kata sandi "${person.nama}" (NPM ${person.npm} / NPP ${person.npp}) akan dikembalikan ke kata sandi default "${defaultPass}".`,
      confirmLabel: "Ya, Reset Password",
      tone: "warning",
    });
    if (!ok) return;
    try {
      const res = await fetch(`/api/pengurus/${person.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resetPassword: true }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      showNotice(
        "ok",
        `Password ${person.nama} berhasil di-reset ke "${json.temporaryPassword || defaultPass}".`
      );
    } catch (err) {
      showNotice(
        "err",
        err instanceof Error ? err.message : "Gagal me-reset kata sandi."
      );
    }
  };

  const handleDeletePengurus = async (person: SafePengurus) => {
    const ok = await confirmAction({
      title: "Hapus Pengurus dari Database?",
      message: `Data "${person.nama}" (NPP ${person.npp}) akan dihapus dan akunnya tidak lagi dapat login.`,
      confirmLabel: "Hapus Data",
      tone: "danger",
    });
    if (!ok) return;
    try {
      const res = await fetch(`/api/pengurus/${person.id}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setPengurusList((prev) => prev.filter((p) => p.id !== person.id));
      showNotice("ok", `Data "${person.nama}" dihapus dari database.`);
    } catch (err) {
      showNotice("err", err instanceof Error ? err.message : "Gagal menghapus pengurus.");
    }
  };

  const periodRecap = useMemo(() => {
    return pengurusList
      .filter((p) => {
        const matchBidang =
          pengurusBidangFilter === "SEMUA" || p.bidang === pengurusBidangFilter;
        const q = pengurusSearch.trim().toLowerCase();
        const matchQ =
          !q ||
          p.nama.toLowerCase().includes(q) ||
          p.npm.toLowerCase().includes(q) ||
          p.npp.toLowerCase().includes(q) ||
          p.jabatan.toLowerCase().includes(q);
        return matchBidang && matchQ;
      })
      .map((p) => {
        const eligibleSessions = sessions.filter(
          (s) => s.bidang === "SEMUA" || s.bidang === p.bidang
        );
        const userEntries = entries.filter((e) => e.userId === p.id);
        const bySession = new Map(userEntries.map((e) => [e.sessionId, e]));

        let hadir = 0;
        let terlambat = 0;
        let izin = 0;
        let sakit = 0;
        let dispensasi = 0;
        let alpa = 0;

        for (const s of eligibleSessions) {
          const ent = bySession.get(s.id);
          if (!ent) {
            if (!s.isOpen) alpa += 1;
            continue;
          }
          if (ent.status === "Hadir") hadir += 1;
          else if (ent.status === "Terlambat") terlambat += 1;
          else if (ent.status === "Izin") izin += 1;
          else if (ent.status === "Sakit") sakit += 1;
          else if (ent.status === "Dispensasi") dispensasi += 1;
          else if (ent.status === "Alpa") alpa += 1;
        }

        const totalSessions = eligibleSessions.length;
        const aktifCount = hadir + terlambat + dispensasi;
        const persentase =
          totalSessions > 0 ? Math.round((aktifCount / totalSessions) * 100) : 0;

        return {
          person: p,
          totalSessions,
          hadir,
          terlambat,
          izin,
          sakit,
          dispensasi,
          alpa,
          persentase,
        };
      });
  }, [pengurusList, sessions, entries, pengurusBidangFilter, pengurusSearch]);

  const exportRecapCsv = () => {
    downloadCsv(
      "rekap-keaktifan-pengurus-hmsi-2026-2027.csv",
      [
        "NPM",
        "NPP",
        "Nama",
        "Bidang",
        "Jabatan",
        "Total Sesi",
        "Hadir",
        "Terlambat",
        "Izin",
        "Sakit",
        "Dispensasi",
        "Alpa",
        "Keaktifan (%)",
      ],
      periodRecap.map((r) => [
        r.person.npm,
        r.person.npp,
        r.person.nama,
        r.person.bidang,
        r.person.jabatan,
        String(r.totalSessions),
        String(r.hadir),
        String(r.terlambat),
        String(r.izin),
        String(r.sakit),
        String(r.dispensasi),
        String(r.alpa),
        `${r.persentase}%`,
      ])
    );
  };

  const exportRecapXlsx = async () => {
    try {
      await exportPeriodRecapXlsx({
        rows: periodRecap,
        totalSessions: sessions.length,
      });
      showNotice("ok", "File Excel (.xlsx) Rekap Keaktifan berhasil diunduh.");
    } catch {
      showNotice("err", "Gagal membuat file Excel (.xlsx).");
    }
  };

  const exportAttendanceXlsx = async (includeSignature: boolean) => {
    if (!selectedSession) return;
    setExportMenuOpen(false);
    try {
      await exportSessionAttendanceXlsx({
        session: selectedSession,
        entries,
        pengurusList,
        includeSignature,
      });
      showNotice(
        "ok",
        includeSignature
          ? `File Excel (.xlsx) absensi "${selectedSession.title}" + Gambar TTD berhasil diunduh.`
          : `File Excel (.xlsx) absensi "${selectedSession.title}" (Tanpa TTD) berhasil diunduh.`
      );
    } catch {
      showNotice("err", "Gagal membuat file Excel (.xlsx).");
    }
  };

  const exportAttendanceCsv = () => {
    if (!selectedSession) return;
    downloadCsv(
      `absensi-${selectedSession.date}-${selectedSession.tokenCode.toLowerCase()}.csv`,
      [
        "NPM",
        "NPP",
        "Nama",
        "Bidang",
        "Jabatan",
        "Status",
        "Terlambat (Menit)",
        "Metode",
        "Catatan",
        "Waktu",
        "Verifikasi",
      ],
      selectedSessionEntries.map((e) => [
        e.npm,
        e.npp,
        e.nama,
        e.bidang,
        e.jabatan,
        e.status,
        String(e.lateMinutes || 0),
        e.method,
        e.note,
        e.checkedInAt
          ? new Date(e.checkedInAt).toLocaleString("id-ID")
          : "Tidak Mengisi",
        e.verifiedBy || "-",
      ])
    );
  };

  const exportPengurusCsv = () => {
    downloadCsv(
      "database-pengurus-hmsi-2026-2027.csv",
      [
        "NPM",
        "NPP",
        "Nama",
        "Email",
        "Bidang",
        "Sub Bidang",
        "Jabatan",
        "Angkatan",
        "No HP",
        "Role",
        "Status",
      ],
      pengurusList.map((p) => [
        p.npm,
        p.npp,
        p.nama,
        p.email,
        p.bidang,
        p.subBidang,
        p.jabatan,
        p.angkatan,
        p.noHp,
        p.role,
        p.statusAktif,
      ])
    );
  };

  const roleMeta = ROLE_LABELS[currentUser.role];

  return (
    <div data-allow-copy="true" className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="liquid-glass-strong overflow-hidden rounded-3xl">
        <MacWindowHeader
          title={`HMSI Portal — ${currentUser.nama} (${roleMeta.label})`}
          rightSlot={
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-rose-700 border border-rose-200 hover:bg-rose-600 hover:text-white transition-colors"
            >
              <LogOut className="h-3 w-3" />
              Logout
            </button>
          }
        />

        {/* Top User Profile & Tabs */}
        <div className="border-b border-white/70 bg-white/35 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              {currentUser.avatarUrl ? (
                <img
                  src={currentUser.avatarUrl}
                  alt={currentUser.nama}
                  className="h-12 w-12 shrink-0 rounded-2xl object-cover shadow-md ring-2 ring-white"
                />
              ) : (
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-purple-900 font-mono text-sm font-bold text-white shadow-md">
                  {currentUser.nama
                    .split(" ")
                    .slice(0, 2)
                    .map((n) => n[0])
                    .join("")}
                </div>
              )}
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-lg font-extrabold text-slate-900 sm:text-xl">
                    {currentUser.nama}
                  </h1>
                  <span
                    className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold ${roleMeta.style}`}
                  >
                    {roleMeta.label}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-slate-600">
                  {currentUser.jabatan} ·{" "}
                  {currentUser.bidang === "CALON"
                    ? "Calon Pengurus (Maba)"
                    : `Bidang ${currentUser.bidang}`}{" "}
                  · {currentUser.npp !== "-" ? `NPP ${currentUser.npp}` : `NPM ${currentUser.npm}`}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50/90 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-600 hover:text-white transition-colors"
            >
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </button>
          </div>

          <div className="mt-4 border-t border-white/50 pt-4 dark:border-white/10">
            <LiquidSegmentedControl
              value={tab}
              onChange={setTab}
              ariaLabel="Navigasi Menu Portal"
              options={[
                {
                  value: "absensi" as const,
                  label: "Absensi & Scan",
                  icon: <ClipboardCheck className="h-3.5 w-3.5 shrink-0" />,
                },
                {
                  value: "login-qr" as const,
                  label: "Barcode Login",
                  icon: <QrCode className="h-3.5 w-3.5 shrink-0" />,
                },
                ...(!isCalonPengurus
                  ? [
                      {
                        value: "pengurus" as const,
                        label: `Pengurus (${pengurusList.length})`,
                        icon: <Database className="h-3.5 w-3.5 shrink-0" />,
                      },
                      {
                        value: "org" as const,
                        label: "Organisasi",
                        icon: <Briefcase className="h-3.5 w-3.5 shrink-0" />,
                      },
                    ]
                  : []),
                ...(isAdminOrAbove
                  ? [
                      {
                        value: "notifikasi" as const,
                        label: "Notifikasi & Push",
                        icon: <BellRing className="h-3.5 w-3.5 shrink-0" />,
                      },
                    ]
                  : []),
                ...(isSuperadmin
                  ? [
                      {
                        value: "aktif" as const,
                        label: "Pengguna Aktif",
                        icon: <Activity className="h-3.5 w-3.5 shrink-0" />,
                      },
                      {
                        value: "cms" as const,
                        label: "Kelola Konten",
                        icon: <FileEdit className="h-3.5 w-3.5 shrink-0" />,
                      },
                      {
                        value: "visibilitas" as const,
                        label: "Hide / Mode MABA",
                        icon: <EyeOff className="h-3.5 w-3.5 shrink-0" />,
                      },
                    ]
                  : []),
                {
                  value: "profil" as const,
                  label: "Profil Saya",
                  icon: <UserCircle2 className="h-3.5 w-3.5 shrink-0" />,
                },
                {
                  value: "riwayat" as const,
                  label: `Riwayat (${myEntries.length})`,
                  icon: <History className="h-3.5 w-3.5 shrink-0" />,
                },
              ]}
            />
          </div>

          <AnimatePresence>
            {toast && (
              <motion.div
                key={toast.text}
                initial={{ opacity: 0, y: -8, scale: 0.985 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.985 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                className={`mt-4 rounded-2xl px-4 py-3 text-xs font-semibold ${
                  toast.type === "ok"
                    ? "border border-emerald-200 bg-emerald-50/95 text-emerald-800"
                    : "border border-rose-200 bg-rose-50/95 text-rose-700"
                }`}
              >
                {toast.text}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={tab}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          >
        {/* TAB 1: ABSENSI, SCANNER BARCODE & ROTATING 30s QR */}
        {tab === "absensi" && (
          <div key="tab-absensi" className="tab-panel-enter p-5 sm:p-8 space-y-8">
            {/* SECTION SCAN BARCODE ABSENSI (ALL ROLES) */}
            <div className="liquid-glass rounded-3xl p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-purple-800 text-white shadow-sm">
                    <ScanLine className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      Scan Barcode Absensi / Isi Presensi
                    </h2>
                    <p className="text-xs text-slate-500">
                      Scan barcode dinamis (berubah tiap 30 detik) untuk hadir, atau ajukan
                      Izin / Sakit / Dispensasi
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowScanner((prev) => !prev)}
                  className="btn-purple-glass inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold"
                >
                  <QrCode className="h-3.5 w-3.5" />
                  {showScanner ? "Tutup Scanner" : "Scan Barcode Absensi"}
                </button>
              </div>

              {showScanner && (
                <div className="space-y-3">
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 mb-1">
                      Catatan Kehadiran Sebelum Scan (Opsional)
                    </label>
                    <input
                      type="text"
                      value={checkNote}
                      onChange={(e) => setCheckNote(e.target.value)}
                      placeholder="Contoh: Hadir di lokasi / datang bersama tim bidang..."
                      className="macos-input w-full rounded-xl px-3.5 py-2 text-xs"
                    />
                  </div>
                  <QrScannerBox
                    title="Kamera Scan Barcode Absensi (Rotasi 30 Detik)"
                    helperText="Arahkan ke Barcode Absensi di layar panitia/proyektor. Jika melewati batas jam mulai, status otomatis tercatat Terlambat."
                    onScan={(qrPayload) =>
                      submitCheckIn({
                        qrPayload,
                        status: "Hadir",
                        note: checkNote,
                      })
                    }
                  />
                </div>
              )}

              <form
                onSubmit={handleManualCodeCheckIn}
                className="grid grid-cols-1 gap-3 md:grid-cols-12"
              >
                <input
                  type="text"
                  value={checkCode}
                  onChange={(e) => setCheckCode(e.target.value)}
                  placeholder="Kode 6 Digit Barcode (30s) / Kode Sesi"
                  className="macos-input rounded-xl px-3.5 py-2.5 font-mono text-xs md:col-span-3"
                />
                <select
                  value={checkStatus}
                  onChange={(e) => setCheckStatus(e.target.value as AttendanceStatus)}
                  className="macos-input rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-700 md:col-span-2"
                >
                  <option value="Hadir">Hadir (Otomatis cek terlambat)</option>
                  <option value="Izin">Izin</option>
                  <option value="Sakit">Sakit</option>
                  <option value="Dispensasi">Dispensasi</option>
                </select>
                <input
                  type="text"
                  value={checkNote}
                  onChange={(e) => setCheckNote(e.target.value)}
                  placeholder="Keterangan (alasan izin / sakit / dispensasi / catatan hadir)"
                  className="macos-input rounded-xl px-3.5 py-2.5 text-xs md:col-span-4"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="btn-purple-glass rounded-full px-4 py-2.5 text-xs font-semibold md:col-span-3"
                >
                  {busy ? "Memproses..." : "Kirim Presensi"}
                </button>
              </form>
            </div>

            {/* KETERANGAN STATUS PRESENSI LENGKAP */}
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
              {ALL_STATUSES.map((st) => (
                <div key={st} className="liquid-glass-subtle rounded-2xl p-3">
                  <span
                    className={`inline-block rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${STATUS_META[st].badge}`}
                  >
                    {st}
                  </span>
                  <p className="mt-1.5 text-[11px] leading-snug text-slate-600">
                    {STATUS_META[st].desc}
                  </p>
                </div>
              ))}
            </div>

            {/* HEADER SESI KEGIATAN + BUAT SESI */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Sesi Absensi Kegiatan / Agenda / Proker
                </h2>
                <p className="text-xs text-slate-500">
                  {sessions.length === 0
                    ? "Data absensi saat ini masih kosong."
                    : `${sessions.length} sesi kegiatan tercatat.`}
                </p>
              </div>
              {isAdminOrAbove && (
                <button
                  type="button"
                  onClick={() => setShowNewSession((prev) => !prev)}
                  className="btn-purple-glass inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Buat Sesi Absensi
                </button>
              )}
            </div>

            {/* CREATE SESSION FORM (ADMIN / SUPERADMIN) */}
            {isAdminOrAbove && showNewSession && (
              <form
                onSubmit={handleCreateSession}
                className="liquid-glass rounded-3xl p-5 sm:p-6 space-y-4"
              >
                <h3 className="text-sm font-bold text-slate-900">
                  Buat Sesi Absensi Baru (Barcode Dinamis 30 Detik)
                </h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <input
                    type="text"
                    required
                    value={newSesTitle}
                    onChange={(e) => setNewSesTitle(e.target.value)}
                    placeholder="Nama Kegiatan / Agenda / Proker"
                    className="macos-input rounded-xl px-3.5 py-2.5 text-xs sm:col-span-2"
                  />
                  <select
                    value={newSesType}
                    onChange={(e) =>
                      setNewSesType(e.target.value as AttendanceSession["type"])
                    }
                    className="macos-input rounded-xl px-3.5 py-2.5 text-xs font-semibold"
                  >
                    <option value="Proker">Proker</option>
                    <option value="Agenda">Agenda</option>
                    <option value="Rapat">Rapat</option>
                  </select>
                  <select
                    value={newSesBidang}
                    onChange={(e) =>
                      setNewSesBidang(e.target.value as AttendanceScope)
                    }
                    className="macos-input rounded-xl px-3.5 py-2.5 text-xs font-semibold"
                  >
                    <option value="PENGURUS">Khusus Pengurus</option>
                    <option value="SEMUA">Semua (Pengurus & Calon Pengurus)</option>
                    {BIDANG_OPTIONS.map((b) => (
                      <option key={b} value={b}>
                        {b === "CALON" ? "Khusus Calon Pengurus" : `Khusus Bidang ${b}`}
                      </option>
                    ))}
                  </select>

                  <div>
                    <label className="block font-mono text-[10px] text-slate-500 mb-1">
                      Tanggal
                    </label>
                    <input
                      type="date"
                      value={newSesDate}
                      onChange={(e) => setNewSesDate(e.target.value)}
                      className="macos-input w-full rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] text-slate-500 mb-1">
                      Jam Mulai
                    </label>
                    <input
                      type="time"
                      value={newSesStart}
                      onChange={(e) => setNewSesStart(e.target.value)}
                      className="macos-input w-full rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] text-amber-700 font-semibold mb-1">
                      Batas Terlambat (Auto-Terlambat)
                    </label>
                    <input
                      type="time"
                      value={newSesLateAfter}
                      onChange={(e) => setNewSesLateAfter(e.target.value)}
                      className="macos-input w-full rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] text-slate-500 mb-1">
                      Jam Selesai
                    </label>
                    <input
                      type="time"
                      value={newSesEnd}
                      onChange={(e) => setNewSesEnd(e.target.value)}
                      className="macos-input w-full rounded-xl px-3 py-2 text-xs"
                    />
                  </div>

                  <input
                    type="text"
                    value={newSesLoc}
                    onChange={(e) => setNewSesLoc(e.target.value)}
                    placeholder="Lokasi kegiatan"
                    className="macos-input rounded-xl px-3.5 py-2.5 text-xs sm:col-span-2 lg:col-span-4"
                  />

                  <label className="flex cursor-pointer items-center gap-2.5 rounded-2xl border border-violet-200/70 bg-violet-50/55 px-3.5 py-2.5 text-xs text-violet-950 sm:col-span-2">
                    <input
                      type="checkbox"
                      checked={newSesRequireSignature}
                      onChange={(e) => setNewSesRequireSignature(e.target.checked)}
                      className="h-4 w-4 rounded accent-violet-600"
                    />
                    <span>
                      <strong className="font-bold">
                        Pakai Tanda Tangan Digital
                      </strong>{" "}
                      (peserta wajib gores TTD langsung di layar saat presensi).
                    </span>
                  </label>

                  <label className="flex cursor-pointer items-center gap-2.5 rounded-2xl border border-violet-200/70 bg-violet-50/55 px-3.5 py-2.5 text-xs text-violet-950 sm:col-span-2">
                    <input
                      type="checkbox"
                      checked={newSesSendNotif}
                      onChange={(e) => setNewSesSendNotif(e.target.checked)}
                      className="h-4 w-4 rounded accent-violet-600"
                    />
                    <span>
                      <strong className="font-bold">
                        Kirim Push &amp; Notifikasi Otomatis
                      </strong>{" "}
                      sesuai audience (khusus jadwal mendatang).
                    </span>
                  </label>
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowNewSession(false)}
                    className="liquid-glass-subtle rounded-full px-4 py-2 text-xs font-semibold text-slate-600"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={busy}
                    className="btn-purple-glass rounded-full px-5 py-2 text-xs font-semibold"
                  >
                    Simpan & Aktifkan Barcode 30 Detik
                  </button>
                </div>
              </form>
            )}

            {/* EMPTY STATE OR SPLIT VIEW */}
            {sessions.length === 0 ? (
              <div className="liquid-glass rounded-3xl p-10 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-100 text-violet-700">
                  <ClipboardCheck className="h-6 w-6" />
                </div>
                <h3 className="mt-4 text-base font-bold text-slate-900">
                  Belum Ada Sesi Absensi Kegiatan
                </h3>
                <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-slate-600">
                  Data absensi masih kosong dan siap dipakai.{" "}
                  {isAdminOrAbove
                    ? 'Klik tombol "Buat Sesi Absensi" di atas untuk memulai presensi dengan Barcode dinamis 30 detik.'
                    : "Tunggu Admin Pelaksana atau Superadmin membuka sesi presensi kegiatan/proker, lalu scan barcode untuk hadir."}
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Filter & Sortir Lengkap Absensi (Waktu, Kategori, Bidang, Pencarian, Urutan Tanggal) */}
                <div className="liquid-glass-subtle rounded-2xl p-3.5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {[
                        {
                          value: "all" as const,
                          label: `Semua (${sessions.length})`,
                        },
                        {
                          value: "upcoming" as const,
                          label: `Yang Akan Datang (${upcomingSessions.length})`,
                        },
                        {
                          value: "past" as const,
                          label: `Yang Sudah Terlewat (${pastSessions.length})`,
                        },
                      ].map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setSessionTimeFilter(opt.value)}
                          className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                            sessionTimeFilter === opt.value
                              ? "btn-purple-glass"
                              : "bg-white/75 text-slate-700 hover:text-violet-800"
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>

                    {(sessionTimeFilter !== "all" ||
                      sessionTypeFilter !== "SEMUA" ||
                      sessionBidangFilter !== "SEMUA_BIDANG" ||
                      sessionSearch.trim() !== "" ||
                      sessionSortBy !== "date_desc") && (
                      <button
                        type="button"
                        onClick={() => {
                          setSessionTimeFilter("all");
                          setSessionTypeFilter("SEMUA");
                          setSessionBidangFilter("SEMUA_BIDANG");
                          setSessionSearch("");
                          setSessionSortBy("date_desc");
                        }}
                        className="text-[11px] font-semibold text-rose-600 hover:underline"
                      >
                        Reset Filter
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        value={sessionSearch}
                        onChange={(e) => setSessionSearch(e.target.value)}
                        placeholder="Cari judul, lokasi, tanggal..."
                        className="macos-input w-full rounded-xl py-2 pl-8 pr-3 text-xs"
                      />
                    </div>
                    <select
                      value={sessionTypeFilter}
                      onChange={(e) =>
                        setSessionTypeFilter(
                          e.target.value as "SEMUA" | AttendanceSession["type"]
                        )
                      }
                      aria-label="Filter Kategori Absensi"
                      className="macos-input rounded-xl px-3 py-2 text-xs font-semibold"
                    >
                      <option value="SEMUA">Kategori: Semua</option>
                      <option value="Rapat">Kategori: Rapat</option>
                      <option value="Proker">Kategori: Proker</option>
                      <option value="Agenda">Kategori: Agenda</option>
                    </select>
                    <select
                      value={sessionBidangFilter}
                      onChange={(e) =>
                        setSessionBidangFilter(
                          e.target.value as "SEMUA_BIDANG" | AttendanceScope
                        )
                      }
                      aria-label="Filter Bidang Absensi"
                      className="macos-input rounded-xl px-3 py-2 text-xs font-semibold"
                    >
                      <option value="SEMUA_BIDANG">Peserta: Semua</option>
                      <option value="PENGURUS">Khusus Pengurus</option>
                      <option value="SEMUA">Umum (Semua)</option>
                      {BIDANG_OPTIONS.map((b) => (
                        <option key={b} value={b}>
                          {b === "CALON" ? "Calon Pengurus" : `Bidang: ${b}`}
                        </option>
                      ))}
                    </select>
                    <select
                      value={sessionSortBy}
                      onChange={(e) =>
                        setSessionSortBy(
                          e.target.value as
                            | "date_desc"
                            | "date_asc"
                            | "nearest"
                            | "title_asc"
                            | "count_desc"
                        )
                      }
                      aria-label="Urutkan Absensi"
                      className="macos-input rounded-xl px-3 py-2 text-xs font-semibold"
                    >
                      <option value="date_desc">Sortir: Tanggal Terbaru</option>
                      <option value="date_asc">Sortir: Tanggal Terlama</option>
                      <option value="nearest">Sortir: Jadwal Terdekat</option>
                      <option value="title_asc">Sortir: Nama (A–Z)</option>
                      <option value="count_desc">Sortir: Peserta Terbanyak</option>
                    </select>
                  </div>
                </div>

                {filteredSessions.length === 0 ? (
                  <div className="liquid-glass rounded-3xl p-8 text-center">
                    <p className="text-sm font-bold text-slate-800">
                      Tidak ada sesi absensi yang cocok dengan filter ini.
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Ubah kata kunci, kategori, atau klik Reset Filter untuk melihat seluruh sesi.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                    {/* Left Session List */}
                    <div className="space-y-3 lg:col-span-4">
                      {filteredSessions.map((ses) => {
                        const active = selectedSession?.id === ses.id;
                        const count = entries.filter((e) => e.sessionId === ses.id).length;
                        const past = isSessionPast(ses);
                        const scopeLabel =
                          ses.bidang === "PENGURUS" || ses.excludeCalon
                            ? "Pengurus"
                            : ses.bidang === "SEMUA"
                            ? "Semua"
                            : ses.bidang;
                        return (
                          <button
                            key={ses.id}
                            type="button"
                            onClick={() => {
                              setSelectedSessionId(ses.id);
                              setStatusFilter("SEMUA");
                            }}
                            className={`w-full rounded-2xl p-4 text-left transition-all ${
                              active
                                ? "btn-purple-glass"
                                : "liquid-glass liquid-hover text-slate-900"
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-1.5">
                              <span
                                className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold ${
                                  active
                                    ? "bg-white/20 text-white"
                                    : "bg-violet-600/12 text-violet-800"
                                }`}
                              >
                                {ses.type} · {scopeLabel}
                              </span>
                              <div className="flex flex-wrap items-center gap-1">
                                <span
                                  className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold ${
                                    past
                                      ? active
                                        ? "bg-white/15 text-violet-200"
                                        : "bg-slate-200/80 text-slate-600"
                                      : active
                                      ? "bg-sky-400/25 text-sky-100"
                                      : "bg-sky-100 text-sky-800"
                                  }`}
                                >
                                  {past ? "Terlewat" : "Akan Datang"}
                                </span>
                                <span
                                  className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold ${
                                    ses.isOpen
                                      ? active
                                        ? "bg-emerald-400/25 text-emerald-100"
                                        : "bg-emerald-100 text-emerald-800"
                                      : active
                                      ? "bg-white/15 text-violet-200"
                                      : "bg-slate-200 text-slate-600"
                                  }`}
                                >
                                  {ses.isOpen ? "Dibuka" : "Ditutup"}
                                </span>
                                {ses.requireSignature && (
                                  <span
                                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold ${
                                      active
                                        ? "bg-amber-300/25 text-amber-100"
                                        : "bg-violet-100 text-violet-800"
                                    }`}
                                  >
                                    <PenTool className="h-2.5 w-2.5" />
                                    TTD
                                  </span>
                                )}
                              </div>
                            </div>
                            <h3 className="mt-2.5 text-sm font-bold leading-snug">
                              {ses.title}
                            </h3>
                            <p
                              className={`mt-1 text-xs ${
                                active ? "text-violet-100/85" : "text-slate-500"
                              }`}
                            >
                              {ses.date} · {ses.timeRange}
                            </p>
                            <p
                              className={`mt-1 font-mono text-[10px] ${
                                active ? "text-violet-200" : "text-amber-700"
                              }`}
                            >
                              Batas terlambat: {ses.lateAfter} WIB · {count} Tercatat
                            </p>
                          </button>
                        );
                      })}
                    </div>

                {/* Right Selected Session Inspector */}
                {selectedSession && (
                  <div className="space-y-6 lg:col-span-8">
                    {/* LIVE 30-SECOND ROTATING ATTENDANCE BARCODE (ADMIN / SUPERADMIN) */}
                    {isAdminOrAbove && selectedSession.isOpen && attQr && (
                      <div className="liquid-glass rounded-3xl p-5 sm:p-6">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-600/12 px-2.5 py-0.5 font-mono text-[10px] font-bold text-violet-800">
                              <Clock className="h-3 w-3" />
                              ROTASI OTOMATIS 30 DETIK
                            </span>
                            <h3 className="mt-1.5 text-base font-bold text-slate-900">
                              Live Barcode Presensi — {selectedSession.title}
                            </h3>
                          </div>
                          <button
                            type="button"
                            onClick={() => setProjectorOpen(true)}
                            className="liquid-glass-subtle inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold text-violet-800 hover:bg-white"
                          >
                            <Maximize2 className="h-3.5 w-3.5" />
                            Mode Proyektor
                          </button>
                        </div>

                        <div className="mt-5 grid grid-cols-1 items-center gap-5 sm:grid-cols-12">
                          <div className="flex justify-center sm:col-span-5">
                            <div className="rounded-2xl border border-violet-200 bg-white qr-surface p-3 shadow-md">
                              <img
                                src={attQr.qrDataUrl}
                                alt="QR Code Presensi Dinamis 30 Detik"
                                className="h-44 w-44"
                              />
                            </div>
                          </div>

                          <div className="space-y-4 sm:col-span-7">
                            <div className="rounded-2xl bg-white/80 p-4 border border-white text-center">
                              <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                                Barcode & Kode 6 Digit Aktif
                              </p>
                              <div className="mt-2">
                                <LinearBarcodeVisual
                                  code={attQr.code}
                                  label={`Sesi ${selectedSession.tokenCode}`}
                                />
                              </div>
                            </div>

                            <div>
                              <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                                <span>Barcode berganti dalam:</span>
                                <span className="font-mono text-violet-800">
                                  {attCountdown} detik
                                </span>
                              </div>
                              <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-violet-100">
                                <div
                                  className="h-full rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-500 transition-all duration-1000"
                                  style={{ width: `${(attCountdown / 30) * 100}%` }}
                                />
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* SESSION DETAILS, STATS & ATTENDEE TABLE */}
                    <div className="liquid-glass rounded-3xl p-5 sm:p-6">
                      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-violet-200/50 pb-4">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-semibold text-violet-700">
                              {selectedSession.type} · Bidang {selectedSession.bidang}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold ${
                                selectedSession.requireSignature
                                  ? "bg-violet-100 text-violet-800"
                                  : "bg-slate-100 text-slate-600"
                              }`}
                            >
                              <PenTool className="h-3 w-3" />
                              {selectedSession.requireSignature
                                ? "Wajib TTD Digital"
                                : "Tanpa TTD"}
                            </span>
                          </div>
                          <h3 className="mt-1 text-lg font-bold text-slate-900">
                            {selectedSession.title}
                          </h3>
                          <p className="mt-1 text-xs text-slate-500">
                            {selectedSession.date} · {selectedSession.timeRange} (Batas
                            terlambat {selectedSession.lateAfter} WIB) ·{" "}
                            {selectedSession.location}
                          </p>
                        </div>

                        {isAdminOrAbove && (
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleToggleSignatureMode(selectedSession)}
                              className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                                selectedSession.requireSignature
                                  ? "bg-violet-600/15 text-violet-900 border border-violet-300/80 hover:bg-violet-600/25"
                                  : "liquid-glass-subtle text-slate-700 hover:bg-white"
                              }`}
                              title="Ubah kewajiban Tanda Tangan Digital pada sesi ini"
                            >
                              <PenTool className="h-3.5 w-3.5 text-violet-600" />
                              {selectedSession.requireSignature
                                ? "TTD: Aktif"
                                : "TTD: Nonaktif"}
                            </button>

                            <button
                              type="button"
                              onClick={() => handleToggleSession(selectedSession)}
                              className="liquid-glass-subtle inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-white"
                            >
                              {selectedSession.isOpen ? (
                                <>
                                  <Lock className="h-3.5 w-3.5 text-amber-600" />
                                  Tutup Sesi
                                </>
                              ) : (
                                <>
                                  <Unlock className="h-3.5 w-3.5 text-emerald-600" />
                                  Buka Sesi
                                </>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={handleMarkAlpaBulk}
                              disabled={busy || sessionStats.belumAbsen === 0}
                              className="liquid-glass-subtle inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-45"
                              title="Tandai semua pengurus yang belum mengisi presensi sebagai Alpa"
                            >
                              <AlertTriangle className="h-3.5 w-3.5" />
                              Tandai Belum Absen = Alpa ({sessionStats.belumAbsen})
                            </button>

                            {/* Excel Export Dropdown: Dengan TTD vs Tanpa TTD */}
                            <div className="relative">
                              <button
                                type="button"
                                onClick={() => setExportMenuOpen((prev) => !prev)}
                                className="liquid-glass-subtle inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-white"
                                title="Unduh Rekap Excel (.xlsx) dengan pilihan memakai TTD atau tidak"
                              >
                                <FileSpreadsheet className="h-3.5 w-3.5" />
                                Excel (.xlsx)
                                <ChevronDown className="h-3.5 w-3.5" />
                              </button>

                              {exportMenuOpen && (
                                <div className="absolute right-0 top-full z-40 mt-2 w-60 rounded-2xl liquid-glass-strong p-1.5 shadow-xl">
                                  <button
                                    type="button"
                                    onClick={() => exportAttendanceXlsx(true)}
                                    className="flex w-full items-start gap-2.5 rounded-xl px-3 py-2 text-left text-xs hover:bg-white/75 transition-colors"
                                  >
                                    <PenTool className="mt-0.5 h-3.5 w-3.5 shrink-0 text-violet-600" />
                                    <span>
                                      <span className="block font-bold text-slate-900">
                                        Excel + Gambar TTD
                                      </span>
                                      <span className="block text-[10px] text-slate-500">
                                        Sertakan kolom tanda tangan asli (.xlsx)
                                      </span>
                                    </span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => exportAttendanceXlsx(false)}
                                    className="mt-0.5 flex w-full items-start gap-2.5 rounded-xl px-3 py-2 text-left text-xs hover:bg-white/75 transition-colors"
                                  >
                                    <FileSpreadsheet className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                                    <span>
                                      <span className="block font-bold text-slate-900">
                                        Excel Tanpa TTD
                                      </span>
                                      <span className="block text-[10px] text-slate-500">
                                        Rekap tabel ringkas tanpa kolom TTD
                                      </span>
                                    </span>
                                  </button>
                                </div>
                              )}
                            </div>

                            <button
                              type="button"
                              onClick={exportAttendanceCsv}
                              className="liquid-glass-subtle inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold text-violet-800 hover:bg-white"
                              title="Unduh format CSV"
                            >
                              <Download className="h-3.5 w-3.5" />
                              CSV
                            </button>
                            {isSuperadmin && (
                              <button
                                type="button"
                                onClick={() => handleDeleteSession(selectedSession)}
                                className="liquid-glass-subtle inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        )}
                      </div>

                      {isCalonPengurus ? (
                        <div className="mt-4">
                          {(() => {
                            const myEntry = entries.find(
                              (e) =>
                                e.sessionId === selectedSession.id &&
                                e.userId === currentUser.id
                            );
                            return myEntry ? (
                              <div className="liquid-glass-subtle flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
                                <div className="flex items-start gap-3">
                                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                                  <div>
                                    <p className="text-sm font-bold text-slate-900">
                                      Presensi Anda Sudah Tercatat
                                    </p>
                                    <p className="mt-0.5 text-xs text-slate-600">
                                      Catatan: {myEntry.note || "-"} · Metode:{" "}
                                      <span className="font-mono text-violet-700">
                                        {myEntry.method}
                                      </span>
                                    </p>
                                    <p className="mt-0.5 font-mono text-[11px] text-slate-500">
                                      Dicatat pukul{" "}
                                      {new Date(myEntry.checkedInAt).toLocaleTimeString(
                                        "id-ID",
                                        { hour: "2-digit", minute: "2-digit" }
                                      )}{" "}
                                      WIB
                                    </p>
                                  </div>
                                </div>
                                <span
                                  className={`rounded-full px-3 py-1 font-mono text-xs font-semibold ${STATUS_META[myEntry.status].badge}`}
                                >
                                  {myEntry.status}
                                  {myEntry.lateMinutes > 0
                                    ? ` +${myEntry.lateMinutes}m`
                                    : ""}
                                </span>
                              </div>
                            ) : (
                              <div className="liquid-glass-subtle rounded-2xl p-5 text-center text-xs text-slate-600">
                                Presensi Anda pada sesi ini <strong>belum tercatat</strong>.
                                Silakan scan QR di layar panitia atau masukkan kode 6 digit
                                pada formulir <strong>Presensi Mandiri</strong> di atas.
                              </div>
                            );
                          })()}
                        </div>
                      ) : (
                        <>
                      {/* COMPLETE STATUS COUNTERS */}
                      <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-7">
                        {ALL_STATUSES.map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() =>
                              setStatusFilter((prev) => (prev === st ? "SEMUA" : st))
                            }
                            className={`rounded-xl p-2.5 text-center transition-all ${
                              statusFilter === st
                                ? "bg-violet-700 text-white shadow-sm"
                                : "liquid-glass-subtle hover:bg-white"
                            }`}
                          >
                            <p className="font-mono text-lg font-extrabold">
                              {sessionStats.counts[st]}
                            </p>
                            <p className="text-[10px] font-semibold">{st}</p>
                          </button>
                        ))}
                        <div className="rounded-xl bg-slate-100/80 p-2.5 text-center border border-white">
                          <p className="font-mono text-lg font-extrabold text-slate-700">
                            {sessionStats.belumAbsen}
                          </p>
                          <p className="text-[10px] font-semibold text-slate-500">
                            Belum Absen
                          </p>
                        </div>
                      </div>

                      {/* ADMIN MANUAL RECORD */}
                      {isAdminOrAbove && (
                        <form
                          onSubmit={handleManualMark}
                          className="mt-4 grid grid-cols-1 gap-2 rounded-2xl liquid-glass-subtle p-3 sm:grid-cols-12"
                        >
                          <select
                            value={manualUserId}
                            onChange={(e) => setManualUserId(e.target.value)}
                            className="macos-input rounded-xl px-3 py-2 text-xs font-medium sm:col-span-4"
                          >
                            {pengurusList.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.nama} ({p.bidang === "CALON" ? "Calon/Maba" : p.bidang})
                              </option>
                            ))}
                          </select>
                          <select
                            value={manualStatus}
                            onChange={(e) =>
                              setManualStatus(e.target.value as AttendanceStatus)
                            }
                            className="macos-input rounded-xl px-3 py-2 text-xs font-semibold sm:col-span-2"
                          >
                            {ALL_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                          <input
                            type="text"
                            value={manualNote}
                            onChange={(e) => setManualNote(e.target.value)}
                            placeholder="Keterangan manual (opsional)"
                            className="macos-input rounded-xl px-3 py-2 text-xs sm:col-span-4"
                          />
                          <button
                            type="submit"
                            disabled={busy}
                            className="btn-purple-glass rounded-full px-3 py-2 text-xs font-semibold sm:col-span-2"
                          >
                            Catat
                          </button>
                        </form>
                      )}

                      {/* ATTENDEE LIST */}
                      <div className="mt-5 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <p className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-600">
                            Rekap Kehadiran ({filteredSessionEntries.length} Data)
                          </p>
                          {statusFilter !== "SEMUA" && (
                            <button
                              type="button"
                              onClick={() => setStatusFilter("SEMUA")}
                              className="text-xs font-semibold text-violet-700 hover:underline"
                            >
                              Tampilkan Semua Status
                            </button>
                          )}
                        </div>

                        {filteredSessionEntries.length === 0 ? (
                          <p className="rounded-2xl liquid-glass-subtle p-6 text-center text-xs text-slate-500">
                            Belum ada data presensi untuk filter ini.
                          </p>
                        ) : (
                          <div className="space-y-2">
                            {filteredSessionEntries.map((entry) => (
                              <div
                                key={entry.id}
                                className="liquid-glass-subtle flex flex-wrap items-center justify-between gap-2 rounded-2xl px-4 py-3"
                              >
                                <div>
                                  <p className="text-sm font-bold text-slate-900">
                                    {entry.nama}
                                  </p>
                                  <p className="font-mono text-[11px] text-slate-500">
                                    NPM {entry.npm} · NPP {entry.npp} ·{" "}
                                    {entry.bidang === "CALON"
                                      ? "Calon Pengurus"
                                      : `Bidang ${entry.bidang}`}
                                  </p>
                                  <p className="mt-0.5 text-xs text-slate-600">
                                    {entry.note}{" "}
                                    <span className="font-mono text-[10px] text-violet-700">
                                      [{entry.method}]
                                    </span>
                                  </p>
                                </div>
                                <div className="flex items-center gap-3">
                                  {entry.signatureDataUrl && (
                                    <div
                                      title="Tanda Tangan Digital Tercatat"
                                      className="rounded-xl border border-violet-200/80 bg-white qr-surface px-2 py-1 shadow-2xs"
                                    >
                                      <SmartImage
                                        src={entry.signatureDataUrl}
                                        alt={`TTD ${entry.nama}`}
                                        width={84}
                                        height={32}
                                        unoptimized
                                        className="h-8 w-20 object-contain"
                                      />
                                    </div>
                                  )}
                                  <div className="text-right">
                                    <span
                                      className={`inline-block rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold ${STATUS_META[entry.status].badge}`}
                                    >
                                      {entry.status}
                                      {entry.lateMinutes > 0
                                        ? ` +${entry.lateMinutes}m`
                                        : ""}
                                    </span>
                                    <p className="mt-0.5 font-mono text-[10px] text-slate-400">
                                      {entry.checkedInAt
                                        ? `${new Date(entry.checkedInAt).toLocaleTimeString(
                                            "id-ID",
                                            {
                                              hour: "2-digit",
                                              minute: "2-digit",
                                            }
                                          )} WIB`
                                        : "Belum / Tidak Mengisi"}
                                    </p>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                        </>
                      )}
                    </div>
                  </div>
                )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: KARTU BARCODE LOGIN (ROTASI 30 DETIK) */}
        {tab === "login-qr" && (
          <div key="tab-login-qr" className="tab-panel-enter p-5 sm:p-8">
            <div className="mx-auto max-w-2xl liquid-glass rounded-3xl p-6 sm:p-8 text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-600/12 px-3 py-1 font-mono text-xs font-semibold text-violet-800">
                <QrCode className="h-3.5 w-3.5" />
                Kartu Barcode Login · Rotasi Otomatis 30 Detik
              </span>
              <h2 className="mt-3 text-xl font-bold text-slate-900">
                Scan untuk Login Cepat Tanpa Kata Sandi
              </h2>
              <p className="mt-1.5 text-xs text-slate-600">
                Buka halaman <strong>/login → Login Barcode (30s)</strong> di HP/perangkat
                lain, lalu scan QR atau masukkan kode 6 digit di bawah sebelum timer habis.
              </p>

              {isSuperadmin && (
                <div className="mt-5 text-left">
                  <label className="block font-mono text-[11px] font-semibold uppercase text-violet-800 mb-1.5">
                    Mode Superadmin — Pilih Pengurus untuk Tampilkan Barcode Login:
                  </label>
                  <select
                    value={loginQrUserId}
                    onChange={(e) => setLoginQrUserId(e.target.value)}
                    className="macos-input w-full rounded-xl px-3.5 py-2.5 text-xs font-semibold"
                  >
                    {pengurusList.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.nama} ({p.bidang} · {p.role})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {loginQr ? (
                <div className="mt-6 flex flex-col items-center">
                  <div className="rounded-3xl border border-violet-200 bg-white qr-surface p-4 shadow-lg">
                    <img
                      src={loginQr.qrDataUrl}
                      alt="Barcode Login 30 Detik"
                      className="h-56 w-56"
                    />
                  </div>
                  <p className="mt-4 text-sm font-bold text-slate-900">
                    {loginQr.title || currentUser.nama}
                  </p>
                  <div className="mt-3 w-full max-w-xs rounded-2xl bg-white/80 p-3 border border-white">
                    <LinearBarcodeVisual
                      code={loginQr.code}
                      label="Kode Login 6 Digit"
                    />
                  </div>

                  <div className="mt-4 w-full max-w-xs">
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                      <span>Berubah otomatis dalam:</span>
                      <span className="font-mono text-violet-800">
                        {loginCountdown} detik
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-violet-100">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-500 transition-all duration-1000"
                        style={{ width: `${(loginCountdown / 30) * 100}%` }}
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <p className="mt-6 text-xs text-slate-500">Memuat Barcode Login...</p>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: DATABASE PENGURUS & CALON PENGURUS */}
        {tab === "pengurus" && !isCalonPengurus && (
          <div key="tab-pengurus" className="tab-panel-enter p-5 sm:p-8 space-y-6">
            <div className="liquid-glass-subtle flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-violet-700" />
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    Database Pengurus HMSI USB YPKP 2026–2027 (SK No. 007)
                  </p>
                  <p className="text-xs text-slate-600">
                    {isSuperadmin
                      ? "Akses penuh Superadmin: tambah, ubah role, hapus, dan ekspor CSV database pengurus."
                      : "Mode baca (Read-Only). Perubahan data dan hak akses dikelola oleh Superadmin."}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <LiquidSegmentedControl
                  value={pengurusView}
                  onChange={setPengurusView}
                  ariaLabel="Tampilan Database Pengurus"
                  options={[
                    {
                      value: "list",
                      label: "Daftar",
                      icon: <Users className="h-3.5 w-3.5 shrink-0" />,
                    },
                    {
                      value: "recap",
                      label: "Rekap Keaktifan",
                      icon: <BarChart3 className="h-3.5 w-3.5 shrink-0" />,
                    },
                  ]}
                />
                {pengurusView === "recap" && (
                  <button
                    type="button"
                    onClick={exportRecapXlsx}
                    className="liquid-glass inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold text-emerald-700"
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5" />
                    Excel (.xlsx)
                  </button>
                )}
                <button
                  type="button"
                  onClick={pengurusView === "recap" ? exportRecapCsv : exportPengurusCsv}
                  className="liquid-glass inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold text-violet-900"
                >
                  <Download className="h-3.5 w-3.5" />
                  {pengurusView === "recap" ? "CSV Rekap" : "Ekspor CSV"}
                </button>
                {isSuperadmin && (
                  <button
                    type="button"
                    onClick={() => {
                      setPengurusView("list");
                      setShowAddPengurus((prev) => !prev);
                    }}
                    className="btn-purple-glass inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    Tambah Pengurus / Maba
                  </button>
                )}
              </div>
            </div>

            {isSuperadmin && showAddPengurus && (
              <form
                onSubmit={handleAddPengurus}
                className="liquid-glass rounded-3xl p-5 sm:p-6 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-slate-900">
                    Tambah Data Pengurus / Calon Pengurus (Maba)
                  </h3>
                  <span className="font-mono text-[11px] text-slate-500">
                    Untuk Maba, pilih Role &quot;Calon Pengurus&quot; lalu cukup isi NPM &amp; Nama
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <select
                    value={pRole}
                    onChange={(e) => {
                      const nextRole = e.target.value as UserRole;
                      setPRole(nextRole);
                      if (nextRole === "calon_pengurus") {
                        setPBidang("CALON");
                        if (!pJabatan.trim()) setPJabatan("Calon Pengurus HMSI");
                        if (!pSubBidang.trim()) setPSubBidang("Kaderisasi / Maba");
                        setPAngkatan("2026");
                      } else if (pBidang === "CALON") {
                        setPBidang("PSDM");
                        if (pJabatan === "Calon Pengurus HMSI") setPJabatan("");
                        if (pSubBidang === "Kaderisasi / Maba") setPSubBidang("");
                      }
                    }}
                    className="macos-input rounded-xl px-3.5 py-2.5 text-xs font-semibold"
                  >
                    <option value="calon_pengurus">Role: Calon Pengurus (Maba)</option>
                    <option value="user">Role: User (Panitia/Pengurus)</option>
                    <option value="admin">Role: Admin (Pelaksana)</option>
                    <option value="superadmin">Role: Superadmin (BPH/Web)</option>
                  </select>
                  <input
                    type="text"
                    value={pNpm}
                    onChange={(e) => setPNpm(e.target.value)}
                    placeholder="NPM (wajib untuk Maba, mis. 2116261001)"
                    className="macos-input rounded-xl px-3.5 py-2.5 text-xs"
                  />
                  <input
                    type="text"
                    value={pNpp}
                    onChange={(e) => setPNpp(e.target.value)}
                    placeholder={
                      pRole === "calon_pengurus"
                        ? "NPP (Kosongkan untuk Maba)"
                        : "NPP (mis. 1.3.25.06.25)"
                    }
                    className="macos-input rounded-xl px-3.5 py-2.5 text-xs"
                  />
                  <input
                    type="text"
                    required
                    value={pNama}
                    onChange={(e) => setPNama(e.target.value)}
                    placeholder="Nama Lengkap"
                    className="macos-input rounded-xl px-3.5 py-2.5 text-xs"
                  />
                  <input
                    type="email"
                    value={pEmail}
                    onChange={(e) => setPEmail(e.target.value)}
                    placeholder="Email Pribadi (Opsional)"
                    className="macos-input rounded-xl px-3.5 py-2.5 text-xs"
                  />
                  <select
                    value={pBidang}
                    onChange={(e) => setPBidang(e.target.value as BidangCode)}
                    className="macos-input rounded-xl px-3.5 py-2.5 text-xs font-semibold"
                  >
                    {BIDANG_OPTIONS.map((b) => (
                      <option key={b} value={b}>
                        {b === "CALON" ? "Calon Pengurus (Maba)" : `Bidang ${b}`}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={pSubBidang}
                    onChange={(e) => setPSubBidang(e.target.value)}
                    placeholder="Sub Bidang / Kelompok Kaderisasi"
                    className="macos-input rounded-xl px-3.5 py-2.5 text-xs"
                  />
                  <input
                    type="text"
                    required
                    value={pJabatan}
                    onChange={(e) => setPJabatan(e.target.value)}
                    placeholder="Jabatan (mis. Calon Pengurus HMSI)"
                    className="macos-input rounded-xl px-3.5 py-2.5 text-xs"
                  />
                  <input
                    type="text"
                    value={pAngkatan}
                    onChange={(e) => setPAngkatan(e.target.value)}
                    placeholder="Angkatan (mis. 2026)"
                    className="macos-input rounded-xl px-3.5 py-2.5 text-xs"
                  />
                  <input
                    type="text"
                    value={pNoHp}
                    onChange={(e) => setPNoHp(e.target.value)}
                    placeholder="No. WhatsApp"
                    className="macos-input rounded-xl px-3.5 py-2.5 text-xs"
                  />
                  <input
                    type="text"
                    value={pPassword}
                    onChange={(e) => setPPassword(e.target.value)}
                    placeholder="Password Awal (default: hmsi2026)"
                    className="macos-input rounded-xl px-3.5 py-2.5 font-mono text-xs sm:col-span-2"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddPengurus(false)}
                    className="liquid-glass-subtle rounded-full px-4 py-2 text-xs font-semibold text-slate-600"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={busy}
                    className="btn-purple-glass rounded-full px-5 py-2 text-xs font-semibold"
                  >
                    Simpan ke Database
                  </button>
                </div>
              </form>
            )}

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <LiquidSegmentedControl
                value={pengurusBidangFilter}
                onChange={setPengurusBidangFilter}
                ariaLabel="Filter Bidang Pengurus"
                options={["SEMUA", ...BIDANG_OPTIONS].map((b) => ({
                  value: b,
                  label: b === "SEMUA" ? "Semua" : b === "CALON" ? "Calon (Maba)" : b,
                }))}
              />
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-violet-500" />
                <input
                  type="text"
                  value={pengurusSearch}
                  onChange={(e) => setPengurusSearch(e.target.value)}
                  placeholder="Cari nama, NPM, NPP, jabatan..."
                  className="macos-input w-full rounded-full py-2 pl-9 pr-4 text-xs sm:w-64"
                />
              </div>
            </div>

            {pengurusView === "recap" ? (
              <div className="space-y-3">
                <div className="liquid-glass-subtle rounded-2xl px-4 py-3 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-2">
                  <span>
                    <strong className="text-slate-900">Rekap Keaktifan Periode 2026–2027:</strong>{" "}
                    Dihitung dari <strong>{sessions.length}</strong> sesi absensi terdaftar
                    (Hadir + Terlambat + Dispensasi). Sesi tertutup yang tidak diisi otomatis dihitung Alpa.
                  </span>
                </div>

                <div className="overflow-x-auto rounded-2xl border border-white/80 bg-white/60">
                  <table className="min-w-full divide-y divide-violet-100 text-left text-xs">
                    <thead className="bg-violet-50/70 font-mono text-[11px] uppercase tracking-wider text-violet-900">
                      <tr>
                        <th className="px-4 py-3">Pengurus</th>
                        <th className="px-3 py-3 text-center">Sesi</th>
                        <th className="px-3 py-3 text-center">Hadir</th>
                        <th className="px-3 py-3 text-center">Telat</th>
                        <th className="px-3 py-3 text-center">Izin/Skt</th>
                        <th className="px-3 py-3 text-center">Disp</th>
                        <th className="px-3 py-3 text-center">Alpa</th>
                        <th className="px-4 py-3">Keaktifan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-violet-100/70">
                      {periodRecap.map((row) => (
                        <tr key={row.person.id} className="hover:bg-white/70 transition-colors">
                          <td className="px-4 py-3">
                            <p className="font-bold text-slate-900">{row.person.nama}</p>
                            <p className="font-mono text-[10px] text-slate-500">
                              {row.person.bidang} · NPP {row.person.npp}
                            </p>
                          </td>
                          <td className="px-3 py-3 text-center font-mono font-semibold text-slate-700">
                            {row.totalSessions}
                          </td>
                          <td className="px-3 py-3 text-center font-mono font-bold text-emerald-700">
                            {row.hadir}
                          </td>
                          <td className="px-3 py-3 text-center font-mono font-semibold text-amber-700">
                            {row.terlambat}
                          </td>
                          <td className="px-3 py-3 text-center font-mono text-sky-700">
                            {row.izin + row.sakit}
                          </td>
                          <td className="px-3 py-3 text-center font-mono text-violet-700">
                            {row.dispensasi}
                          </td>
                          <td className="px-3 py-3 text-center font-mono font-bold text-rose-600">
                            {row.alpa}
                          </td>
                          <td className="px-4 py-3 min-w-[140px]">
                            <div className="flex items-center gap-2">
                              <div className="h-2 flex-1 overflow-hidden rounded-full bg-violet-100">
                                <div
                                  className={`h-full rounded-full ${
                                    row.persentase >= 80
                                      ? "bg-emerald-500"
                                      : row.persentase >= 50
                                      ? "bg-amber-500"
                                      : "bg-rose-500"
                                  }`}
                                  style={{ width: `${row.persentase}%` }}
                                />
                              </div>
                              <span className="font-mono text-[11px] font-bold text-slate-800 w-9 text-right">
                                {row.persentase}%
                              </span>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
            <div className="overflow-x-auto rounded-2xl border border-white/80 bg-white/60">
              <table className="min-w-full divide-y divide-violet-100 text-left text-xs">
                <thead className="bg-violet-50/70 font-mono text-[11px] uppercase tracking-wider text-violet-900">
                  <tr>
                    <th className="px-4 py-3">Pengurus</th>
                    <th className="px-4 py-3">Bidang & Jabatan</th>
                    <th className="px-4 py-3">Email Pribadi</th>
                    <th className="px-4 py-3">Role Akses</th>
                    {isSuperadmin && <th className="px-4 py-3 text-right">Aksi</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-violet-100/70">
                  {filteredPengurus.map((p) => (
                    <tr key={p.id} className="hover:bg-white/70 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          {p.avatarUrl ? (
                            <img
                              src={p.avatarUrl}
                              alt={p.nama}
                              loading="lazy"
                              decoding="async"
                              className="h-8 w-8 shrink-0 rounded-xl object-cover ring-1 ring-white"
                            />
                          ) : (
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-violet-100 font-mono text-[10px] font-bold text-violet-800">
                              {p.nama
                                .split(" ")
                                .slice(0, 2)
                                .map((n) => n[0])
                                .join("")}
                            </div>
                          )}
                          <div>
                            <p className="font-bold text-slate-900">{p.nama}</p>
                            <p className="font-mono text-[11px] text-slate-500">
                              NPM {p.npm} · NPP {p.npp} · {p.angkatan}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-block rounded-full bg-violet-600/12 px-2 py-0.5 font-mono text-[10px] font-semibold text-violet-800">
                          {p.bidang}
                        </span>
                        <p className="mt-1 font-medium text-slate-800">{p.jabatan}</p>
                        <p className="text-[11px] text-slate-500">{p.subBidang}</p>
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {p.email ? (
                          p.email
                        ) : (
                          <span className="italic text-slate-400">Belum diisi</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {isSuperadmin && p.id !== currentUser.id ? (
                          <select
                            value={p.role}
                            onChange={(e) =>
                              handleChangeRole(p, e.target.value as UserRole)
                            }
                            className="macos-input rounded-full px-2.5 py-1 font-mono text-[11px] font-semibold"
                          >
                            <option value="superadmin">superadmin</option>
                            <option value="admin">admin</option>
                            <option value="user">user</option>
                            <option value="calon_pengurus">calon_pengurus</option>
                          </select>
                        ) : (
                          <span
                            className={`inline-block rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold ${ROLE_LABELS[p.role].style}`}
                          >
                            {ROLE_LABELS[p.role].label}
                          </span>
                        )}
                      </td>
                      {isSuperadmin && (
                        <td className="px-4 py-3 text-right">
                          {p.id !== currentUser.id ? (
                            <div className="inline-flex items-center justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => handleResetPassword(p)}
                                title={`Reset password ${p.nama} ke default`}
                                aria-label={`Reset password ${p.nama}`}
                                className="rounded-lg p-1.5 text-amber-600 hover:bg-amber-50 transition-colors"
                              >
                                <RotateCcw className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeletePengurus(p)}
                                title={`Hapus ${p.nama}`}
                                aria-label={`Hapus ${p.nama}`}
                                className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50 transition-colors"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          ) : (
                            <span className="font-mono text-[10px] text-slate-400">
                              Aktif
                            </span>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            )}
          </div>
        )}

        {/* TAB 3.5: OPERASIONAL ORGANISASI (PENDAFTAR, KAS, ARSIP, KALENDER, SERTIFIKAT, MERCH) */}
        {tab === "org" && !isCalonPengurus && (
          <div key="tab-org" className="tab-panel-enter p-5 sm:p-8">
            <PortalOrgPanel
              currentUser={currentUser}
              pengurusList={pengurusList}
              initialRegistrations={initialRegistrations}
              initialFinanceLogs={initialFinanceLogs}
              initialKasPayments={initialKasPayments}
              initialDocuments={initialDocuments}
              initialAgendas={initialAgendas}
              initialMerch={initialMerch}
              initialCertificates={initialCertificates}
              onNotice={showNotice}
            />
          </div>
        )}

        {/* TAB 3B: BROADCAST NOTIFIKASI & PUSH (ADMIN / SUPERADMIN) */}
        {tab === "notifikasi" && isAdminOrAbove && (
          <div key="tab-notifikasi" className="tab-panel-enter p-5 sm:p-8">
            <NotificationManagerPanel
              pengurusList={pengurusList}
              initialNotifications={initialNotifications}
              initialSubscriberStats={initialSubscriberStats}
              onNotice={showNotice}
            />
          </div>
        )}

        {/* TAB 3C: PANTAU PENGGUNA AKTIF (SUPERADMIN ONLY) */}
        {tab === "aktif" && isSuperadmin && (
          <div key="tab-aktif" className="tab-panel-enter p-5 sm:p-8">
            <ActiveUsersPanel />
          </div>
        )}

        {/* TAB 4: KELOLA KONTEN CMS (SUPERADMIN ONLY) */}
        {tab === "cms" && isSuperadmin && (
          <div key="tab-cms" className="tab-panel-enter p-5 sm:p-8">
            <CmsManagerPanel
              initialNews={initialNews}
              initialPrograms={initialPrograms}
              initialGallery={initialGallery}
              initialAspirations={initialAspirations}
              initialHeroMedia={initialHeroMedia}
              onNotice={showNotice}
            />
          </div>
        )}

        {/* TAB 4B: KONTROL VISIBILITAS / MODE KADERISASI MABA (SUPERADMIN ONLY) */}
        {tab === "visibilitas" && isSuperadmin && (
          <div key="tab-visibilitas" className="tab-panel-enter p-5 sm:p-8">
            <VisibilityControlPanel
              initialVisibility={initialVisibility ?? DEFAULT_SITE_VISIBILITY}
              onNotice={showNotice}
            />
          </div>
        )}

        {/* TAB 5: PROFIL PRIBADI (ALL ROLES) */}
        {tab === "profil" && (
          <div key="tab-profil" className="tab-panel-enter p-5 sm:p-8">
            <ProfileSettingsPanel
              user={currentUser}
              onProfileUpdated={(updated) => {
                setCurrentUser(updated);
                setPengurusList((prev) =>
                  prev.map((p) => (p.id === updated.id ? updated : p))
                );
              }}
              onNotice={showNotice}
            />
          </div>
        )}

        {/* TAB 6: RIWAYAT KEHADIRAN SAYA */}
        {tab === "riwayat" && (
          <div key="tab-riwayat" className="tab-panel-enter p-5 sm:p-8 space-y-6">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {ALL_STATUSES.map((st) => (
                <div key={st} className="liquid-glass rounded-2xl p-4 text-center">
                  <p className="font-mono text-2xl font-extrabold text-slate-900">
                    {myEntries.filter((e) => e.status === st).length}
                  </p>
                  <span
                    className={`mt-1 inline-block rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${STATUS_META[st].badge}`}
                  >
                    {st}
                  </span>
                </div>
              ))}
            </div>

            {myEntries.length === 0 ? (
              <div className="liquid-glass rounded-3xl p-10 text-center text-sm text-slate-500">
                Belum ada riwayat kehadiran tercatat. Buka tab{" "}
                <strong>Absensi & Scan</strong> untuk melakukan check-in kegiatan.
              </div>
            ) : (
              <div className="space-y-3">
                {myEntries.map((entry) => {
                  const ses = sessions.find((s) => s.id === entry.sessionId);
                  return (
                    <div
                      key={entry.id}
                      className="liquid-glass flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4"
                    >
                      <div className="flex items-start gap-3">
                        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-violet-600" />
                        <div>
                          <p className="text-sm font-bold text-slate-900">
                            {ses?.title || "Kegiatan HMSI"}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {ses?.date || "-"} · {entry.note} ({entry.method})
                          </p>
                        </div>
                      </div>
                      <span
                        className={`rounded-full px-3 py-1 font-mono text-xs font-semibold ${STATUS_META[entry.status].badge}`}
                      >
                        {entry.status}
                        {entry.lateMinutes > 0 ? ` +${entry.lateMinutes}m` : ""}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Role Legend Strip */}
      {isCalonPengurus ? (
        <div className="mt-6 liquid-glass-subtle rounded-2xl p-4 text-xs flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-bold text-slate-900">
            <Users className="h-4 w-4 text-emerald-700" />
            Akun Calon Pengurus (Mahasiswa Baru / Kader HMSI)
          </div>
          <p className="text-slate-600">
            Akses aktif: Login (NPM / Barcode 30s), Absensi Kegiatan &amp; Riwayat Kehadiran, serta Edit Profil &amp; E-ID Card.
          </p>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {(["superadmin", "admin", "user", "calon_pengurus"] as UserRole[]).map((r) => (
            <div key={r} className="liquid-glass-subtle rounded-2xl p-4 text-xs">
              <div className="flex items-center gap-2 font-bold text-slate-900">
                {r === "superadmin" ? (
                  <ShieldCheck className="h-4 w-4 text-violet-700" />
                ) : r === "admin" ? (
                  <KeyRound className="h-4 w-4 text-violet-700" />
                ) : r === "calon_pengurus" ? (
                  <UserPlus className="h-4 w-4 text-emerald-700" />
                ) : (
                  <Users className="h-4 w-4 text-violet-700" />
                )}
                {ROLE_LABELS[r].label}
              </div>
              <p className="mt-1 text-slate-600">{ROLE_LABELS[r].desc}</p>
            </div>
          ))}
        </div>
      )}

      {/* POPUP KONFIRMASI ABSENSI BERHASIL BESERTA CATATANNYA */}
      {typeof document !== "undefined" &&
        checkInReceipt &&
        createPortal(
          <div
            className="fixed inset-0 z-[95] flex items-center justify-center bg-violet-950/60 p-4 sm:p-6 backdrop-blur-md"
            onClick={() => setCheckInReceipt(null)}
            role="dialog"
            aria-modal="true"
            aria-label="Konfirmasi Absensi Berhasil"
          >
            <div
              className="liquid-glass-strong flex max-h-[min(88dvh,720px)] w-full max-w-md flex-col overflow-hidden rounded-3xl shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="shrink-0">
                <MacWindowHeader
                  title="Konfirmasi Presensi Tercatat"
                  rightSlot={
                    <button
                      type="button"
                      onClick={() => setCheckInReceipt(null)}
                      aria-label="Tutup konfirmasi absensi"
                      className="flex h-7 w-7 items-center justify-center rounded-full bg-white/80 text-slate-600 hover:bg-violet-700 hover:text-white transition-colors"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  }
                />
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-4">
                <div className="text-center">
                  <div
                    className={`mx-auto flex h-14 w-14 items-center justify-center rounded-2xl text-white shadow-lg ${
                      checkInReceipt.entry.status === "Terlambat"
                        ? "bg-gradient-to-br from-amber-500 to-orange-600"
                        : "bg-gradient-to-br from-emerald-500 to-teal-700"
                    }`}
                  >
                    <CheckCircle2 className="h-7 w-7" />
                  </div>
                  <h3 className="mt-3 text-lg font-extrabold text-slate-900">
                    Absensi Berhasil Dicatat!
                  </h3>
                  <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
                    <span
                      className={`inline-flex items-center rounded-full px-3 py-0.5 font-mono text-xs font-bold ${STATUS_META[checkInReceipt.entry.status].badge}`}
                    >
                      {checkInReceipt.entry.status}
                      {checkInReceipt.entry.lateMinutes > 0
                        ? ` (${checkInReceipt.entry.lateMinutes} mnt)`
                        : ""}
                    </span>
                    <span className="rounded-full bg-violet-600/12 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-violet-800">
                      {checkInReceipt.entry.method}
                    </span>
                  </div>
                </div>

                <div className="liquid-glass-subtle rounded-2xl p-4 space-y-2 text-xs">
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Kegiatan</span>
                    <span className="font-bold text-slate-900 text-right">
                      {checkInReceipt.sessionTitle}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Nama Pengurus</span>
                    <span className="font-semibold text-slate-800 text-right">
                      {checkInReceipt.entry.nama}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">NPM / NPP</span>
                    <span className="font-mono font-semibold text-slate-700 text-right">
                      {checkInReceipt.entry.npm} · {checkInReceipt.entry.npp}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Waktu Tercatat</span>
                    <span className="font-mono font-semibold text-violet-700 text-right">
                      {new Intl.DateTimeFormat("id-ID", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                        second: "2-digit",
                      }).format(new Date(checkInReceipt.entry.checkedInAt))}{" "}
                      WIB
                    </span>
                  </div>
                </div>

                <div className="liquid-glass-tinted rounded-2xl p-4">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-violet-800">
                    Catatan / Keterangan Presensi
                  </p>
                  <p className="mt-1 text-sm font-medium leading-relaxed text-slate-800">
                    {checkInReceipt.entry.note || "Hadir tepat waktu"}
                  </p>
                </div>

                {checkInReceipt.entry.signatureDataUrl && (
                  <div className="rounded-2xl border border-violet-200/80 bg-white qr-surface p-3 text-center">
                    <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Tanda Tangan Digital Tercatat
                    </p>
                    <SmartImage
                      src={checkInReceipt.entry.signatureDataUrl}
                      alt={`Tanda tangan ${checkInReceipt.entry.nama}`}
                      width={200}
                      height={76}
                      unoptimized
                      className="mx-auto mt-1.5 h-16 w-48 object-contain"
                    />
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setCheckInReceipt(null)}
                  className="btn-purple-glass w-full rounded-full px-5 py-3 text-xs font-bold"
                >
                  Selesai &amp; Tutup
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* MODAL GORES TANDA TANGAN DIGITAL PRESENSI (LIVE DRAWING) */}
      <SignaturePadModal
        open={Boolean(pendingSignatureCheckIn)}
        sessionTitle={pendingSignatureCheckIn?.sessionTitle || "Presensi Kegiatan HMSI"}
        participantName={currentUser.nama}
        participantNpm={currentUser.npm}
        busy={busy}
        onCancel={() => setPendingSignatureCheckIn(null)}
        onConfirm={(signatureDataUrl) => {
          if (!pendingSignatureCheckIn) return;
          submitCheckIn({
            sessionId: pendingSignatureCheckIn.sessionId,
            status: pendingSignatureCheckIn.status,
            note: pendingSignatureCheckIn.note,
            signatureGrant: pendingSignatureCheckIn.signatureGrant,
            signatureDataUrl,
          });
        }}
      />

      {/* FULLSCREEN PROJECTOR MODAL FOR 30-SECOND ROTATING ATTENDANCE BARCODE */}
      {typeof document !== "undefined" &&
        projectorOpen &&
        selectedSession &&
        attQr &&
        createPortal(
          <div
            className="fixed inset-0 z-[95] flex items-center justify-center bg-violet-950/80 p-4 sm:p-6 backdrop-blur-md"
            onClick={() => setProjectorOpen(false)}
            role="dialog"
            aria-modal="true"
            aria-label={`Mode Proyektor ${selectedSession.title}`}
          >
            <div
              className="liquid-glass-strong flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl text-center shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="shrink-0">
                <MacWindowHeader
                  title={`Mode Proyektor — ${selectedSession.title}`}
                  rightSlot={
                    <button
                      type="button"
                      onClick={() => setProjectorOpen(false)}
                      aria-label="Tutup proyektor"
                      className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-slate-700 hover:bg-violet-700 hover:text-white"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  }
                />
              </div>
              <div className="flex-1 overflow-y-auto p-6 sm:p-8 flex flex-col items-center">
                <span className="rounded-full bg-violet-600/15 px-3.5 py-1 font-mono text-xs font-bold text-violet-800">
                  Scan untuk Absensi · Batas Terlambat {selectedSession.lateAfter} WIB
                </span>
                <h2 className="mt-3 text-2xl font-extrabold text-slate-900">
                  {selectedSession.title}
                </h2>
                <div className="mt-6 rounded-3xl border-2 border-violet-200 bg-white qr-surface p-5 shadow-xl">
                  <img
                    src={attQr.qrDataUrl}
                    alt="Proyektor QR Code Absensi"
                    className="h-64 w-64 sm:h-72 sm:w-72"
                  />
                </div>
                <div className="mt-5">
                  <LinearBarcodeVisual code={attQr.code} />
                </div>
                <div className="mt-5 w-full max-w-sm">
                  <p className="font-mono text-xs font-semibold text-violet-900">
                    Barcode berubah otomatis dalam {attCountdown} detik
                  </p>
                  <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-violet-100">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-500 transition-all duration-1000"
                      style={{ width: `${(attCountdown / 30) * 100}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
