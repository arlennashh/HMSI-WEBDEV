import { promises as fs } from "fs";
import path from "path";
import crypto from "crypto";
import { newsArticles, type NewsArticle } from "@/data/news";
import { programs as initialProgramsSeed, type Program } from "@/data/programs";
import { galleryItems as initialGallerySeed, type GalleryItem } from "@/data/gallery";
import {
  initialPublicAspirations,
  type PublicAspiration,
} from "@/data/aspirations";
import {
  initialAgendaEvents,
  initialArchiveDocuments,
  initialCertificates,
  initialMerchItems,
  type AgendaEvent,
  type ArchiveDocument,
  type CertificateRecord,
  type FinanceRecord,
  type KasPayment,
  type MerchItem,
  type ProgramRegistration,
} from "@/data/extras";
import {
  DEFAULT_SITE_VISIBILITY,
  type SiteVisibilityConfig,
} from "@/data/visibility";
import {
  DEFAULT_HERO_MEDIA,
  type HeroMediaConfig,
} from "@/data/heroMedia";
import {
  INITIAL_NOTIFICATIONS,
  type PushSubscriptionRecord,
  type SiteNotification,
  type VapidKeyPair,
} from "@/data/notifications";

export { DEFAULT_SITE_VISIBILITY, type SiteVisibilityConfig };
export { DEFAULT_HERO_MEDIA, type HeroMediaConfig };
export {
  INITIAL_NOTIFICATIONS,
  type PushSubscriptionRecord,
  type SiteNotification,
  type VapidKeyPair,
};

export type UserRole = "superadmin" | "admin" | "user" | "calon_pengurus";

export type BidangCode =
  | "BPH"
  | "PSDM"
  | "BKS"
  | "HUMAS"
  | "BEKRAF"
  | "MEDINKOM"
  | "CALON";

export interface PengurusRecord {
  id: string;
  npm: string;
  npp: string;
  nama: string;
  email: string;
  passwordHash: string;
  qrSecret: string;
  role: UserRole;
  jabatan: string;
  bidang: BidangCode;
  subBidang: string;
  angkatan: string;
  noHp: string;
  avatarUrl: string;
  bio: string;
  instagram: string;
  linkedin: string;
  skills: string;
  statusAktif: "Aktif" | "Nonaktif";
  createdAt: string;
}

export type SafePengurus = Omit<PengurusRecord, "passwordHash" | "qrSecret">;

export type AttendanceStatus =
  | "Hadir"
  | "Terlambat"
  | "Izin"
  | "Sakit"
  | "Dispensasi"
  | "Alpa";

export type CheckInMethod = "Barcode/QR" | "Kode 6 Digit" | "Manual Admin";

export interface AttendanceEntry {
  id: string;
  sessionId: string;
  userId: string;
  npm: string;
  npp: string;
  nama: string;
  bidang: BidangCode;
  jabatan: string;
  status: AttendanceStatus;
  lateMinutes: number;
  note: string;
  method: CheckInMethod;
  checkedInAt: string;
  verifiedBy?: string;
  signatureDataUrl?: string;
}

export type AttendanceScope = BidangCode | "SEMUA" | "PENGURUS";

export interface AttendanceSession {
  id: string;
  title: string;
  type: "Proker" | "Agenda" | "Rapat";
  bidang: AttendanceScope;
  date: string;
  startTime: string;
  lateAfter: string;
  endTime: string;
  timeRange: string;
  location: string;
  tokenCode: string;
  secretKey: string;
  isOpen: boolean;
  requireSignature?: boolean;
  excludeCalon?: boolean;
  createdBy: string;
  createdByName: string;
  createdAt: string;
}

export interface MediaLibraryItem {
  id: string;
  url: string;
  mediaType: "image" | "video";
  name: string;
  folder: string;
  storage: "cloudinary" | "local" | "inline" | "external";
  publicId?: string;
  bytes?: number;
  createdBy?: string;
  createdAt: string;
}

export interface ContactMessageRecord {
  id: string;
  referenceId: string;
  type: "Pesan Umum" | "Media Partner / Sponsorship";
  name: string;
  email: string;
  organization: string;
  subject: string;
  message: string;
  createdAt: string;
}

export interface DatabaseSchema {
  schemaVersion: number;
  pengurus: PengurusRecord[];
  sessions: AttendanceSession[];
  entries: AttendanceEntry[];
  news: NewsArticle[];
  programs: Program[];
  gallery: GalleryItem[];
  aspirations: PublicAspiration[];
  programRegistrations: ProgramRegistration[];
  financeLogs: FinanceRecord[];
  kasPayments: KasPayment[];
  documents: ArchiveDocument[];
  agendas: AgendaEvent[];
  merchItems: MerchItem[];
  certificates: CertificateRecord[];
  siteVisibility: SiteVisibilityConfig;
  heroMedia: HeroMediaConfig;
  notifications: SiteNotification[];
  pushSubscriptions: PushSubscriptionRecord[];
  vapidKeys?: VapidKeyPair;
  mediaLibrary?: MediaLibraryItem[];
  contactMessages?: ContactMessageRecord[];
}

// Version 8: Tambah heroMedia (foto/video beranda), notifications, pushSubscriptions & vapidKeys untuk PWA Push
const CURRENT_SCHEMA_VERSION = 8;

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 32).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, key] = stored.split(":");
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 32);
  const keyBuf = Buffer.from(key, "hex");
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export function sanitizePengurus(record: PengurusRecord): SafePengurus {
  const { passwordHash: _p, qrSecret: _q, ...safe } = record;
  void _p;
  void _q;
  return {
    ...safe,
    avatarUrl: safe.avatarUrl || "",
    bio: safe.bio || "",
    instagram: safe.instagram || "",
    linkedin: safe.linkedin || "",
    skills: safe.skills || "",
  };
}

const DB_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DB_DIR, "hmsi-db.json");

interface RawSeedPengurus {
  npm: string;
  npp: string;
  nama: string;
  role: UserRole;
  jabatan: string;
  bidang: BidangCode;
  subBidang: string;
  angkatan: string;
  emailSlug: string;
}

const OFFICIAL_PENGURUS_SEED: RawSeedPengurus[] = [
  { npm: "-", npp: "1.3.24.05.10", nama: "Muhammad Gilar Reza Pahlevy", role: "superadmin", jabatan: "Walikota Mahasiswa", bidang: "BPH", subBidang: "Pimpinan Inti", angkatan: "2024", emailSlug: "gilar.reza" },
  { npm: "2116241006", npp: "1.3.24.05.04", nama: "Muhammad Rizki Hidayatullah", role: "superadmin", jabatan: "Wakil Walikota Mahasiswa", bidang: "BPH", subBidang: "Pimpinan Inti", angkatan: "2024", emailSlug: "rizki.hidayatullah" },
  { npm: "2116251035", npp: "1.3.25.06.02", nama: "Fadhiil Muhammad", role: "superadmin", jabatan: "Sekretaris Umum", bidang: "BPH", subBidang: "Kesekretariatan", angkatan: "2025", emailSlug: "fadhiil.muhammad" },
  { npm: "2116251016", npp: "1.3.25.06.07", nama: "Ariena Amarantha", role: "admin", jabatan: "Bendahara Umum", bidang: "BPH", subBidang: "Kebendaharaan", angkatan: "2025", emailSlug: "ariena.amarantha" },

  { npm: "2116241024", npp: "1.3.24.05.12", nama: "Fitrianing Rahayu", role: "admin", jabatan: "Ketua Bidang Pengembangan Sumber Daya Manusia", bidang: "PSDM", subBidang: "Pimpinan Bidang", angkatan: "2024", emailSlug: "fitrianing.rahayu" },
  { npm: "2116251029", npp: "1.3.25.06.03", nama: "Arya Mahardhika Irawan", role: "superadmin", jabatan: "Ketua Sub Bidang Kaderisasi & Pengelola Website", bidang: "PSDM", subBidang: "Sub Bidang Kaderisasi", angkatan: "2025", emailSlug: "arya.mahardhika" },
  { npm: "2116241032", npp: "1.3.24.05.16", nama: "Muchamad Rizky Nur Farizal", role: "user", jabatan: "Ketua Sub Bidang Pendidikan", bidang: "PSDM", subBidang: "Sub Bidang Pendidikan", angkatan: "2024", emailSlug: "rizky.farizal" },
  { npm: "2116251028", npp: "1.3.25.06.01", nama: "Nesya Pertiwi", role: "user", jabatan: "Ketua Sub Bidang Rumah Tangga", bidang: "PSDM", subBidang: "Sub Bidang Rumah Tangga", angkatan: "2025", emailSlug: "nesya.pertiwi" },
  { npm: "2116251034", npp: "1.3.25.06.15", nama: "Denis Adrian Saputra", role: "user", jabatan: "Staff Bidang Pengembangan Sumber Daya Manusia", bidang: "PSDM", subBidang: "Staff Bidang PSDM", angkatan: "2025", emailSlug: "denis.adrian" },
  { npm: "2116241031", npp: "1.3.24.05.09", nama: "Kesha Ralfa Syahwaputra", role: "user", jabatan: "Staff Bidang Pengembangan Sumber Daya Manusia", bidang: "PSDM", subBidang: "Staff Bidang PSDM", angkatan: "2024", emailSlug: "kesha.ralfa" },
  { npm: "2116251032", npp: "1.3.25.06.04", nama: "Siti Haula Fauziah", role: "user", jabatan: "Staff Bidang Pengembangan Sumber Daya Manusia", bidang: "PSDM", subBidang: "Staff Bidang PSDM", angkatan: "2025", emailSlug: "siti.haula" },

  { npm: "2116241033", npp: "1.3.24.05.02", nama: "Siti Nurkholisoh", role: "admin", jabatan: "Ketua Bidang Hubungan Masyarakat", bidang: "HUMAS", subBidang: "Pimpinan Bidang", angkatan: "2024", emailSlug: "siti.nurkholisoh" },
  { npm: "2116251025", npp: "1.3.25.06.19", nama: "Cello Zafier Aprilio", role: "user", jabatan: "Ketua Sub Bidang Eksternal", bidang: "HUMAS", subBidang: "Sub Bidang Eksternal", angkatan: "2025", emailSlug: "cello.zafier" },
  { npm: "2116251013", npp: "1.3.25.06.06", nama: "Wirdiyawan Ramadhan", role: "user", jabatan: "Ketua Sub Bidang Internal", bidang: "HUMAS", subBidang: "Sub Bidang Internal", angkatan: "2025", emailSlug: "wirdiyawan.ramadhan" },
  { npm: "2116251030", npp: "1.3.25.06.14", nama: "Abdani Permata Islam", role: "user", jabatan: "Staff Bidang Hubungan Masyarakat", bidang: "HUMAS", subBidang: "Staff Bidang HUMAS", angkatan: "2025", emailSlug: "abdani.permata" },
  { npm: "2116231030", npp: "1.3.24.05.21", nama: "Mochammad Athian Fadly", role: "user", jabatan: "Staff Bidang Hubungan Masyarakat", bidang: "HUMAS", subBidang: "Staff Bidang HUMAS", angkatan: "2023", emailSlug: "athian.fadly" },
  { npm: "2116241025", npp: "1.3.24.05.18", nama: "Marsa Raihhadatul Aisy Septia", role: "user", jabatan: "Staff Bidang Hubungan Masyarakat", bidang: "HUMAS", subBidang: "Staff Bidang HUMAS", angkatan: "2024", emailSlug: "marsa.aisy" },
  { npm: "2116251024", npp: "1.3.25.06.13", nama: "Siti Amalia Azhar", role: "user", jabatan: "Staff Bidang Hubungan Masyarakat", bidang: "HUMAS", subBidang: "Staff Bidang HUMAS", angkatan: "2025", emailSlug: "siti.amalia" },

  { npm: "2116241026", npp: "1.3.24.05.01", nama: "Indra Nazru Dwi Purwanto", role: "admin", jabatan: "Ketua Bidang Ekonomi dan Kreatif", bidang: "BEKRAF", subBidang: "Pimpinan Bidang", angkatan: "2024", emailSlug: "indra.nazru" },
  { npm: "2116241023", npp: "1.3.24.05.07", nama: "Anggi Natalia Rachma", role: "user", jabatan: "Ketua Sub Bidang Ekonomi", bidang: "BEKRAF", subBidang: "Sub Bidang Ekonomi", angkatan: "2024", emailSlug: "anggi.natalia" },
  { npm: "2116251031", npp: "1.3.25.06.10", nama: "Rasya Saputra", role: "user", jabatan: "Ketua Sub Bidang Kreatif", bidang: "BEKRAF", subBidang: "Sub Bidang Kreatif", angkatan: "2025", emailSlug: "rasya.saputra" },
  { npm: "2116251027", npp: "1.3.25.06.16", nama: "Gina Sri Nur’aeni", role: "user", jabatan: "Staff Bidang Ekonomi dan Kreatif", bidang: "BEKRAF", subBidang: "Staff Bidang BEKRAF", angkatan: "2025", emailSlug: "gina.nuraeni" },
  { npm: "2116241027", npp: "1.3.24.05.20", nama: "Rega Sabrina Fatmawati", role: "user", jabatan: "Staff Bidang Ekonomi dan Kreatif", bidang: "BEKRAF", subBidang: "Staff Bidang BEKRAF", angkatan: "2024", emailSlug: "rega.sabrina" },
  { npm: "2116241019", npp: "1.3.24.05.17", nama: "Gidion Ladimo", role: "user", jabatan: "Staff Bidang Ekonomi dan Kreatif", bidang: "BEKRAF", subBidang: "Staff Bidang BEKRAF", angkatan: "2024", emailSlug: "gidion.ladimo" },
  { npm: "2116251003", npp: "1.3.25.06.08", nama: "Yusup Suwandi", role: "user", jabatan: "Staff Bidang Ekonomi dan Kreatif", bidang: "BEKRAF", subBidang: "Staff Bidang BEKRAF", angkatan: "2025", emailSlug: "yusup.suwandi" },

  { npm: "2116241034", npp: "1.3.24.05.15", nama: "Raffa Fajar Islami", role: "admin", jabatan: "Ketua Bidang Kepedulian Sosial", bidang: "BKS", subBidang: "Pimpinan Bidang", angkatan: "2024", emailSlug: "raffa.fajar" },
  { npm: "2116241011", npp: "1.3.24.05.22", nama: "Dimas Nugraha", role: "user", jabatan: "Staff Bidang Kepedulian Sosial", bidang: "BKS", subBidang: "Staff Bidang BKS", angkatan: "2024", emailSlug: "dimas.nugraha" },
  { npm: "2116251005", npp: "1.3.25.06.20", nama: "Arvi Nici Nurdin", role: "user", jabatan: "Staff Bidang Kepedulian Sosial", bidang: "BKS", subBidang: "Staff Bidang BKS", angkatan: "2025", emailSlug: "arvi.nici" },
  { npm: "2116251004", npp: "1.3.25.06.21", nama: "Keyzia Wivellya Azmi", role: "user", jabatan: "Staff Bidang Kepedulian Sosial", bidang: "BKS", subBidang: "Staff Bidang BKS", angkatan: "2025", emailSlug: "keyzia.wivellya" },
  { npm: "2116241020", npp: "1.3.24.05.19", nama: "Aldi Surya Putra", role: "user", jabatan: "Staff Bidang Kepedulian Sosial", bidang: "BKS", subBidang: "Staff Bidang BKS", angkatan: "2024", emailSlug: "aldi.surya" },
  { npm: "2116251018", npp: "1.3.25.06.09", nama: "Abdu Maruf As Syayid Ibnu Salam", role: "user", jabatan: "Staff Bidang Kepedulian Sosial", bidang: "BKS", subBidang: "Staff Bidang BKS", angkatan: "2025", emailSlug: "abdu.maruf" },
  { npm: "2116241007", npp: "1.3.24.05.11", nama: "Arij Maulana Achmad", role: "user", jabatan: "Staff Bidang Kepedulian Sosial", bidang: "BKS", subBidang: "Staff Bidang BKS", angkatan: "2024", emailSlug: "arij.maulana" },

  { npm: "2116251026", npp: "1.3.25.06.12", nama: "Dinan Sukma Soviaurahman", role: "admin", jabatan: "Ketua Bidang Media Informasi dan Komunikasi", bidang: "MEDINKOM", subBidang: "Pimpinan Bidang", angkatan: "2025", emailSlug: "dinan.sukma" },
  { npm: "2116251002", npp: "1.3.25.06.17", nama: "Revanza Rayandika Putra", role: "user", jabatan: "Ketua Sub Bidang Desain", bidang: "MEDINKOM", subBidang: "Sub Bidang Desain", angkatan: "2025", emailSlug: "revanza.rayandika" },
  { npm: "2116251007", npp: "1.3.25.06.05", nama: "Muhammad Rizqi Abdul Aziz", role: "user", jabatan: "Ketua Sub Bidang Informasi", bidang: "MEDINKOM", subBidang: "Sub Bidang Informasi", angkatan: "2025", emailSlug: "rizqi.aziz" },
  { npm: "2116241013", npp: "1.3.24.05.06", nama: "Muhamad Rama Wijaya", role: "user", jabatan: "Staff Bidang Media Informasi dan Komunikasi", bidang: "MEDINKOM", subBidang: "Staff Bidang MEDINKOM", angkatan: "2024", emailSlug: "rama.wijaya" },
  { npm: "2116251017", npp: "1.3.25.06.11", nama: "Rheiza Ahmad Nursyamsu Fauzy", role: "user", jabatan: "Staff Bidang Media Informasi dan Komunikasi", bidang: "MEDINKOM", subBidang: "Staff Bidang MEDINKOM", angkatan: "2025", emailSlug: "rheiza.ahmad" },
  { npm: "2116251019", npp: "1.3.25.06.18", nama: "Razan Hafiz Muyassar", role: "user", jabatan: "Staff Bidang Media Informasi dan Komunikasi", bidang: "MEDINKOM", subBidang: "Staff Bidang MEDINKOM", angkatan: "2025", emailSlug: "razan.hafiz" },
];

function createSeedData(): DatabaseSchema {
  const now = new Date().toISOString();
  const superHash = hashPassword("superadmin123");
  const adminHash = hashPassword("admin123");
  const userHash = hashPassword("hmsi2026");

  const pengurus: PengurusRecord[] = OFFICIAL_PENGURUS_SEED.map((item, idx) => ({
    id: `hmsi-2627-${String(idx + 1).padStart(2, "0")}`,
    npm: item.npm,
    npp: item.npp,
    nama: item.nama,
    email: "",
    passwordHash:
      item.role === "superadmin"
        ? superHash
        : item.role === "admin"
        ? adminHash
        : userHash,
    qrSecret: crypto
      .createHash("sha256")
      .update(`hmsi-qr-secret:${item.npp}:${item.emailSlug}`)
      .digest("hex")
      .slice(0, 32),
    role: item.role,
    jabatan: item.jabatan,
    bidang: item.bidang,
    subBidang: item.subBidang,
    angkatan: item.angkatan,
    noHp: "-",
    avatarUrl: "",
    bio: "",
    instagram: "",
    linkedin: "",
    skills: "",
    statusAktif: "Aktif",
    createdAt: now,
  }));

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    pengurus,
    sessions: [],
    entries: [],
    news: [...newsArticles],
    programs: [...initialProgramsSeed],
    gallery: [...initialGallerySeed],
    aspirations: [...initialPublicAspirations],
    programRegistrations: [],
    financeLogs: [],
    kasPayments: [],
    documents: [...initialArchiveDocuments],
    agendas: [...initialAgendaEvents],
    merchItems: [...initialMerchItems],
    certificates: [...initialCertificates],
    siteVisibility: { ...DEFAULT_SITE_VISIBILITY },
    heroMedia: { ...DEFAULT_HERO_MEDIA },
    notifications: [...INITIAL_NOTIFICATIONS],
    pushSubscriptions: [],
  };
}

let memoryCache: DatabaseSchema | null = null;
let memoryCacheAt = 0;
let writeQueue: Promise<void> = Promise.resolve();

const REDIS_URL = (
  process.env.UPSTASH_REDIS_REST_URL ||
  process.env.KV_REST_API_URL ||
  ""
).replace(/\/+$/, "");
const REDIS_TOKEN =
  process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || "";
const REDIS_KEY = process.env.HMSI_DB_REDIS_KEY || "hmsi:db:v7";
const REMOTE_CACHE_TTL_MS = 10000;

export function getStorageMode(): "upstash-redis" | "local-json" {
  return REDIS_URL && REDIS_TOKEN ? "upstash-redis" : "local-json";
}

async function readRemoteRaw(): Promise<string | null> {
  if (!REDIS_URL || !REDIS_TOKEN) return null;
  const res = await fetch(`${REDIS_URL}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${REDIS_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(["GET", REDIS_KEY]),
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`Redis GET gagal (${res.status})`);
  }
  const json = (await res.json()) as { result?: string | null };
  return typeof json?.result === "string" ? json.result : null;
}

async function writeRemoteRaw(serialized: string): Promise<void> {
  if (!REDIS_URL || !REDIS_TOKEN) return;
  const res = await fetch(`${REDIS_URL}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${REDIS_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(["SET", REDIS_KEY, serialized]),
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`Redis SET gagal (${res.status})`);
  }
}

function normalizeDb(parsed: Partial<DatabaseSchema>): {
  db: DatabaseSchema;
  needsPersist: boolean;
} {
  let needsPersist = parsed.schemaVersion !== CURRENT_SCHEMA_VERSION;

  const hasValidPengurus = Array.isArray(parsed.pengurus) && parsed.pengurus.length > 0;
  const pengurus: PengurusRecord[] = hasValidPengurus
    ? parsed.pengurus!.map((p) => {
        const rawEmail = typeof p.email === "string" ? p.email.trim() : "";
        const cleanedEmail = rawEmail.toLowerCase().endsWith("@hmsi-usbypkp.ac.id")
          ? ""
          : rawEmail;
        if (cleanedEmail !== rawEmail) needsPersist = true;
        return {
          ...p,
          email: cleanedEmail,
          avatarUrl: p.avatarUrl || "",
          bio: p.bio || "",
          instagram: p.instagram || "",
          linkedin: p.linkedin || "",
          skills: p.skills || "",
        };
      })
    : createSeedData().pengurus;
  if (!hasValidPengurus) needsPersist = true;

  const sessions = Array.isArray(parsed.sessions) ? parsed.sessions : [];
  if (!Array.isArray(parsed.sessions)) needsPersist = true;

  const entries = Array.isArray(parsed.entries) ? parsed.entries : [];
  if (!Array.isArray(parsed.entries)) needsPersist = true;

  const news = Array.isArray(parsed.news) ? parsed.news : [...newsArticles];
  if (!Array.isArray(parsed.news)) needsPersist = true;

  const programs = Array.isArray(parsed.programs)
    ? parsed.programs
    : [...initialProgramsSeed];
  if (!Array.isArray(parsed.programs)) needsPersist = true;

  const gallery = Array.isArray(parsed.gallery)
    ? parsed.gallery.map((g) => {
        const cat = String(g.category || "");
        if (cat === "BEKRAF & MEDINKOM") {
          needsPersist = true;
          const isMedinkom = /medinkom|si info|publikasi|media/i.test(
            `${g.title} ${g.caption}`
          );
          return {
            ...g,
            category: (isMedinkom
              ? "MEDINKOM & Media"
              : "BEKRAF & Kreatif") as GalleryItem["category"],
          };
        }
        return g;
      })
    : [...initialGallerySeed];
  if (!Array.isArray(parsed.gallery)) needsPersist = true;

  const hasAspirations = Array.isArray(parsed.aspirations);
  const aspirations = hasAspirations
    ? parsed.aspirations!.map((a) => ({
        ...a,
        isVisible: typeof a.isVisible === "boolean" ? a.isVisible : true,
      }))
    : [...initialPublicAspirations];
  if (!hasAspirations) needsPersist = true;

  const programRegistrations = Array.isArray(parsed.programRegistrations)
    ? parsed.programRegistrations
    : [];
  if (!Array.isArray(parsed.programRegistrations)) needsPersist = true;

  const financeLogs = Array.isArray(parsed.financeLogs) ? parsed.financeLogs : [];
  if (!Array.isArray(parsed.financeLogs)) needsPersist = true;

  const kasPayments = Array.isArray(parsed.kasPayments) ? parsed.kasPayments : [];
  if (!Array.isArray(parsed.kasPayments)) needsPersist = true;

  const documents = Array.isArray(parsed.documents)
    ? parsed.documents
    : [...initialArchiveDocuments];
  if (!Array.isArray(parsed.documents)) needsPersist = true;

  const agendas = Array.isArray(parsed.agendas)
    ? parsed.agendas
    : [...initialAgendaEvents];
  if (!Array.isArray(parsed.agendas)) needsPersist = true;

  const merchItems = Array.isArray(parsed.merchItems)
    ? parsed.merchItems
    : [...initialMerchItems];
  if (!Array.isArray(parsed.merchItems)) needsPersist = true;

  const certificates = Array.isArray(parsed.certificates)
    ? parsed.certificates
    : [...initialCertificates];
  if (!Array.isArray(parsed.certificates)) needsPersist = true;

  const rawVis = parsed.siteVisibility;
  const siteVisibility: SiteVisibilityConfig =
    rawVis && typeof rawVis === "object"
      ? {
          hideTentang: Boolean(rawVis.hideTentang),
          hideBidang: Boolean(rawVis.hideBidang),
          hideProker: Boolean(rawVis.hideProker),
          hideBerita: Boolean(rawVis.hideBerita),
          hideGaleri: Boolean(rawVis.hideGaleri),
          hideMerch: Boolean(rawVis.hideMerch),
          hideSertifikat: Boolean(rawVis.hideSertifikat),
          hideAspirasi: Boolean(rawVis.hideAspirasi),
          hideKontak: Boolean(rawVis.hideKontak),
          hiddenMessage:
            typeof rawVis.hiddenMessage === "string" && rawVis.hiddenMessage.trim()
              ? rawVis.hiddenMessage.trim()
              : DEFAULT_SITE_VISIBILITY.hiddenMessage,
          updatedBy: typeof rawVis.updatedBy === "string" ? rawVis.updatedBy : undefined,
          updatedAt: typeof rawVis.updatedAt === "string" ? rawVis.updatedAt : undefined,
        }
      : { ...DEFAULT_SITE_VISIBILITY };
  if (!rawVis) needsPersist = true;

  const rawHero = parsed.heroMedia;
  const heroMedia: HeroMediaConfig =
    rawHero && typeof rawHero === "object"
      ? {
          mediaType:
            rawHero.mediaType === "video" || rawHero.mediaType === "youtube"
              ? rawHero.mediaType
              : "image",
          url:
            typeof rawHero.url === "string" && rawHero.url.trim()
              ? rawHero.url.trim()
              : DEFAULT_HERO_MEDIA.url,
          posterUrl:
            typeof rawHero.posterUrl === "string"
              ? rawHero.posterUrl.trim()
              : DEFAULT_HERO_MEDIA.posterUrl,
          alt:
            typeof rawHero.alt === "string" && rawHero.alt.trim()
              ? rawHero.alt.trim()
              : DEFAULT_HERO_MEDIA.alt,
          showOverlay:
            typeof rawHero.showOverlay === "boolean"
              ? rawHero.showOverlay
              : DEFAULT_HERO_MEDIA.showOverlay,
          eyebrow:
            typeof rawHero.eyebrow === "string"
              ? rawHero.eyebrow.trim()
              : DEFAULT_HERO_MEDIA.eyebrow,
          title:
            typeof rawHero.title === "string"
              ? rawHero.title.trim()
              : DEFAULT_HERO_MEDIA.title,
          ctaLabel:
            typeof rawHero.ctaLabel === "string"
              ? rawHero.ctaLabel.trim()
              : DEFAULT_HERO_MEDIA.ctaLabel,
          ctaHref:
            typeof rawHero.ctaHref === "string" && rawHero.ctaHref.trim()
              ? rawHero.ctaHref.trim()
              : DEFAULT_HERO_MEDIA.ctaHref,
          autoplay:
            typeof rawHero.autoplay === "boolean"
              ? rawHero.autoplay
              : DEFAULT_HERO_MEDIA.autoplay,
          muted:
            typeof rawHero.muted === "boolean"
              ? rawHero.muted
              : DEFAULT_HERO_MEDIA.muted,
          loop:
            typeof rawHero.loop === "boolean"
              ? rawHero.loop
              : DEFAULT_HERO_MEDIA.loop,
          controls:
            typeof rawHero.controls === "boolean"
              ? rawHero.controls
              : DEFAULT_HERO_MEDIA.controls,
          updatedBy:
            typeof rawHero.updatedBy === "string" ? rawHero.updatedBy : undefined,
          updatedAt:
            typeof rawHero.updatedAt === "string" ? rawHero.updatedAt : undefined,
        }
      : { ...DEFAULT_HERO_MEDIA };
  if (!rawHero) needsPersist = true;

  const notifications = Array.isArray(parsed.notifications)
    ? parsed.notifications
    : [...INITIAL_NOTIFICATIONS];
  if (!Array.isArray(parsed.notifications)) needsPersist = true;

  const pushSubscriptions = Array.isArray(parsed.pushSubscriptions)
    ? parsed.pushSubscriptions
    : [];
  if (!Array.isArray(parsed.pushSubscriptions)) needsPersist = true;

  const vapidKeys =
    parsed.vapidKeys &&
    typeof parsed.vapidKeys.publicKey === "string" &&
    typeof parsed.vapidKeys.privateKey === "string" &&
    parsed.vapidKeys.publicKey &&
    parsed.vapidKeys.privateKey
      ? parsed.vapidKeys
      : undefined;

  const mediaLibrary = Array.isArray(parsed.mediaLibrary)
    ? parsed.mediaLibrary
    : [];

  const contactMessages = Array.isArray(parsed.contactMessages)
    ? parsed.contactMessages
    : [];

  return {
    db: {
      schemaVersion: CURRENT_SCHEMA_VERSION,
      pengurus,
      sessions,
      entries,
      news,
      programs,
      gallery,
      aspirations,
      programRegistrations,
      financeLogs,
      kasPayments,
      documents,
      agendas,
      merchItems,
      certificates,
      siteVisibility,
      heroMedia,
      notifications,
      pushSubscriptions,
      vapidKeys,
      mediaLibrary,
      contactMessages,
    },
    needsPersist,
  };
}

function isCacheValid(cache: DatabaseSchema | null): cache is DatabaseSchema {
  return Boolean(
    cache &&
      cache.schemaVersion === CURRENT_SCHEMA_VERSION &&
      Array.isArray(cache.pengurus) &&
      Array.isArray(cache.sessions) &&
      Array.isArray(cache.entries) &&
      Array.isArray(cache.news) &&
      Array.isArray(cache.programs) &&
      Array.isArray(cache.gallery) &&
      Array.isArray(cache.aspirations) &&
      Array.isArray(cache.programRegistrations) &&
      Array.isArray(cache.financeLogs) &&
      Array.isArray(cache.kasPayments) &&
      Array.isArray(cache.documents) &&
      Array.isArray(cache.agendas) &&
      Array.isArray(cache.merchItems) &&
      Array.isArray(cache.certificates) &&
      Boolean(cache.siteVisibility) &&
      Boolean(cache.heroMedia) &&
      Array.isArray(cache.notifications) &&
      Array.isArray(cache.pushSubscriptions)
  );
}

export async function readDb(): Promise<DatabaseSchema> {
  const isRemote = getStorageMode() === "upstash-redis";
  if (
    isCacheValid(memoryCache) &&
    (!isRemote || Date.now() - memoryCacheAt < REMOTE_CACHE_TTL_MS)
  ) {
    return memoryCache;
  }

  try {
    const raw = isRemote
      ? await readRemoteRaw()
      : await fs.readFile(DB_PATH, "utf-8");

    if (raw) {
      const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;

      // Graceful upgrade & self-healing normalization for v3..v8 files
      if (
        (parsed.schemaVersion === 3 ||
          parsed.schemaVersion === 4 ||
          parsed.schemaVersion === 5 ||
          parsed.schemaVersion === 6 ||
          parsed.schemaVersion === 7 ||
          parsed.schemaVersion === CURRENT_SCHEMA_VERSION) &&
        Array.isArray(parsed.pengurus)
      ) {
        const { db, needsPersist } = normalizeDb(parsed);
        memoryCache = db;
        memoryCacheAt = Date.now();
        if (needsPersist) {
          await writeDb(db);
        }
        return db;
      }
    }
  } catch {
    if (isCacheValid(memoryCache)) {
      return memoryCache;
    }
    // will seed fresh below
  }

  const seeded = createSeedData();
  await writeDb(seeded);
  return seeded;
}

export async function writeDb(data: DatabaseSchema): Promise<void> {
  memoryCache = data;
  memoryCacheAt = Date.now();
  const serialized = JSON.stringify(data);

  writeQueue = writeQueue
    .catch(() => undefined)
    .then(async () => {
      if (getStorageMode() === "upstash-redis") {
        await writeRemoteRaw(serialized);
        return;
      }
      try {
        await fs.mkdir(DB_DIR, { recursive: true });
        const tmpPath = `${DB_PATH}.tmp`;
        await fs.writeFile(tmpPath, JSON.stringify(data, null, 2), "utf-8");
        await fs.rename(tmpPath, DB_PATH);
      } catch {
        try {
          await fs.writeFile(DB_PATH, JSON.stringify(data, null, 2), "utf-8");
        } catch {
          // Fallback to in-memory cache if filesystem is read-only
        }
      }
    });

  await writeQueue;
}
