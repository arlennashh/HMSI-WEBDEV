import type { BidangCode } from "@/lib/db";

export interface ProgramRegistration {
  id: string;
  programId: string;
  programTitle: string;
  bidang: string;
  name: string;
  npm: string;
  email: string;
  phone: string;
  note: string;
  createdAt: string;
}

export type FinanceType = "Pemasukan" | "Pengeluaran";

export interface FinanceRecord {
  id: string;
  date: string;
  type: FinanceType;
  category: string;
  title: string;
  amount: number;
  note: string;
  recordedBy: string;
  createdAt: string;
}

export interface KasPayment {
  id: string;
  userId: string;
  month: string; // YYYY-MM
  amount: number;
  status: "Lunas" | "Belum";
  paidAt?: string;
  updatedBy?: string;
}

export type DocumentCategory =
  | "Notulensi Rapat"
  | "SK & Legalitas"
  | "Template Surat"
  | "Proposal & LPJ"
  | "GBHPK & AD/ART";

export interface ArchiveDocument {
  id: string;
  title: string;
  category: DocumentCategory;
  date: string;
  url: string;
  summary: string;
  uploadedBy: string;
  createdAt: string;
}

export interface AgendaEvent {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  location: string;
  bidang: BidangCode | "SEMUA";
  type: "Proker" | "Rapat" | "Agenda";
  description: string;
  createdBy: string;
}

export type MerchCategory =
  | "PDH & Kemeja"
  | "Apparel"
  | "Aksesoris"
  | "Layanan Kreatif";

export type MerchStatus = "Pre-Order Dibuka" | "Ready Stock" | "PO Ditutup";

export interface MerchItem {
  id: string;
  name: string;
  category: MerchCategory;
  price: number;
  status: MerchStatus;
  sizes: string[];
  image: string;
  description: string;
  waNumber: string;
}

export type CertRole = "Peserta" | "Panitia" | "Pemateri" | "Pengurus";

export interface CertificateRecord {
  id: string;
  certNumber: string;
  recipientName: string;
  npm: string;
  eventName: string;
  role: CertRole;
  issuedDate: string;
  bidang: string;
  status: "Valid" | "Dicabut";
}

export const initialArchiveDocuments: ArchiveDocument[] = [
  {
    id: "doc-gbhpk-2627",
    title: "GBHPK HMSI USB YPKP Bandung Periode 2026–2027",
    category: "GBHPK & AD/ART",
    date: "2026-10-01",
    url: "/bidang",
    summary:
      "Garis Besar Haluan Program Kerja resmi 5 Bidang (PSDM, BKS, HUMAS, BEKRAF, MEDINKOM) beserta parameter keberhasilan.",
    uploadedBy: "Sekretaris Umum",
    createdAt: "2026-10-01T08:00:00.000Z",
  },
  {
    id: "doc-sk-007",
    title: "SK Pengangkatan Pengurus No. 007/WALMA/SKep/HMSI-USBYPKP/X/2026",
    category: "SK & Legalitas",
    date: "2026-10-12",
    url: "/tentang",
    summary:
      "Surat Keputusan resmi penetapan 38 Pengurus HMSI Fakultas Teknik USB YPKP Bandung periode 2026–2027.",
    uploadedBy: "Sekretaris Umum",
    createdAt: "2026-10-12T08:00:00.000Z",
  },
  {
    id: "doc-template-notulensi",
    title: "Standar Format Surat, Proposal Kegiatan & Notulensi Rapat HMSI",
    category: "Template Surat",
    date: "2026-10-20",
    url: "/kontak",
    summary:
      "Panduan penomoran surat resmi, kop Fakultas Teknik USB YPKP, template proposal kegiatan, dan format LPJ bidang.",
    uploadedBy: "Fadhiil Muhammad",
    createdAt: "2026-10-20T08:00:00.000Z",
  },
];

export const initialAgendaEvents: AgendaEvent[] = [
  {
    id: "ag-rapat-pleno",
    title: "Rapat Pleno & Evaluasi Proker Triwulan",
    date: "2026-11-29",
    startTime: "15:30",
    endTime: "18:00",
    location: "Student Center Lt. 3 USB YPKP Bandung",
    bidang: "SEMUA",
    type: "Rapat",
    description:
      "Monitoring capaian program kerja 5 bidang, evaluasi kehadiran pengurus, dan sinkronisasi jadwal kegiatan bulan depan.",
    createdBy: "BPH HMSI",
  },
  {
    id: "ag-workshop-si",
    title: "Pelatihan & Workshop Kompetensi SI 2026",
    date: "2026-12-06",
    startTime: "09:00",
    endTime: "15:00",
    location: "Lab Komputer & Auditorium USB YPKP Bandung",
    bidang: "PSDM",
    type: "Proker",
    description:
      "Workshop intensif pengembangan sistem web modern dan basis data bersama praktisi & alumni Sistem Informasi.",
    createdBy: "Bidang PSDM",
  },
  {
    id: "ag-si-berbagi",
    title: "SI Berbagi & Bakti Sosial Akhir Tahun",
    date: "2026-12-13",
    startTime: "08:00",
    endTime: "13:00",
    location: "Bandung & Sekitar Kampus USB YPKP",
    bidang: "BKS",
    type: "Proker",
    description:
      "Penyaluran donasi dan aksi kepedulian sosial mahasiswa Sistem Informasi kepada masyarakat sekitar.",
    createdBy: "Bidang BKS",
  },
  {
    id: "ag-po-kemeja",
    title: "Batas Akhir Pre-Order Kemeja SI & PDH HMSI",
    date: "2026-12-20",
    startTime: "08:00",
    endTime: "21:00",
    location: "Online / Stand BEKRAF Student Center Lt. 3",
    bidang: "BEKRAF",
    type: "Agenda",
    description:
      "Penutupan gelombang Pre-Order Kemeja Sistem Informasi dan PDH Pengurus periode 2026–2027.",
    createdBy: "Bidang BEKRAF",
  },
];

export const initialMerchItems: MerchItem[] = [
  {
    id: "merch-kemeja-si",
    name: "Kemeja Resmi Sistem Informasi (Kemeja SI)",
    category: "PDH & Kemeja",
    price: 165000,
    status: "Pre-Order Dibuka",
    sizes: ["S", "M", "L", "XL", "XXL"],
    image: "/images/hero-hmsi.jpg",
    description:
      "Kemeja identitas resmi mahasiswa Program Studi Sistem Informasi USB YPKP Bandung. Bahan American Drill adem, bordir komputer presisi lambang HMSI & USB YPKP.",
    waNumber: "6281931390535",
  },
  {
    id: "merch-pdh-hmsi",
    name: "PDH Pengurus HMSI Periode 2026–2027",
    category: "PDH & Kemeja",
    price: 175000,
    status: "Pre-Order Dibuka",
    sizes: ["S", "M", "L", "XL", "XXL"],
    image: "/images/event-seminar.jpg",
    description:
      "Pakaian Dinas Harian resmi Pengurus HMSI USB YPKP Bandung dengan potongan modern, warna identitas himpunan, serta bordir nama & bidang.",
    waNumber: "6281931390535",
  },
  {
    id: "merch-lanyard-si",
    name: "Lanyard & Card Holder Sistem Informasi",
    category: "Aksesoris",
    price: 35000,
    status: "Ready Stock",
    sizes: ["All Size"],
    image: "/images/event-workshop.svg",
    description:
      "Lanyard tisu printing 2 sisi eksklusif bertema ungu modern HMSI USB YPKP lengkap dengan pengait logam kokoh & ID card holder.",
    waNumber: "6281931390535",
  },
  {
    id: "merch-sticker-pack",
    name: "Sticker Pack & Pin Enamel HMSI",
    category: "Aksesoris",
    price: 20000,
    status: "Ready Stock",
    sizes: ["1 Paket (6 pcs)"],
    image: "/images/event-hackathon.svg",
    description:
      "Paket stiker vinyl tahan air bertema Sistem Informasi & coding + pin lambang resmi HMSI untuk laptop maupun tas kuliah.",
    waNumber: "6281931390535",
  },
];

export const initialCertificates: CertificateRecord[] = [
  {
    id: "cert-2026-001",
    certNumber: "HMSI/CERT/2026/001",
    recipientName: "Arya Mahardhika Irawan",
    npm: "2116251029",
    eventName: "Pengangkatan Pengurus HMSI USB YPKP Periode 2026–2027",
    role: "Pengurus",
    issuedDate: "12 Oktober 2026",
    bidang: "PSDM",
    status: "Valid",
  },
  {
    id: "cert-2026-002",
    certNumber: "HMSI/CERT/2026/002",
    recipientName: "Muhammad Gilar Reza Pahlevy",
    npm: "-",
    eventName: "Pengangkatan Pengurus HMSI USB YPKP Periode 2026–2027",
    role: "Pengurus",
    issuedDate: "12 Oktober 2026",
    bidang: "BPH",
    status: "Valid",
  },
];
