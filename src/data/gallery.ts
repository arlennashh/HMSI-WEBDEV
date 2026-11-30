export type GalleryCategory =
  | "Semua"
  | "PSDM & Akademik"
  | "BKS & Sosial"
  | "HUMAS & Eksternal"
  | "BEKRAF & Kreatif"
  | "MEDINKOM & Media";

export interface GalleryItem {
  id: string;
  title: string;
  category: Exclude<GalleryCategory, "Semua">;
  date: string;
  location: string;
  image: string;
  caption: string;
  span?: "wide" | "normal";
}

export const galleryItems: GalleryItem[] = [
  {
    id: "gal-1",
    title: "SI Berbagi — Aksi Sosial Bidang BKS",
    category: "BKS & Sosial",
    date: "Periode HMSI",
    location: "Bandung & Sekitar Kampus",
    image: "/images/hero-hmsi.jpg",
    caption:
      "Salah satu program kerja unggulan Bidang Kepedulian Sosial (BKS) dalam berbagi manfaat dan menumbuhkan empati mahasiswa Sistem Informasi.",
    span: "wide",
  },
  {
    id: "gal-2",
    title: "Layanan Kreatif & Merchandise — BEKRAF",
    category: "BEKRAF & Kreatif",
    date: "Periode HMSI",
    location: "Student Center USB YPKP",
    image: "/images/event-hackathon.svg",
    caption:
      "Salah satu kegiatan Bidang Ekonomi Kreatif (BEKRAF) dalam pengembangan layanan kreatif, Kemeja SI, dan PDH HMSI.",
  },
  {
    id: "gal-3",
    title: "OFATEK — Pengenalan HMSI Mahasiswa Baru FT",
    category: "HUMAS & Eksternal",
    date: "Awal Semester",
    location: "Fakultas Teknik USB YPKP Bandung",
    image: "/images/event-seminar.jpg",
    caption:
      "Pengenalan Himpunan Mahasiswa Sistem Informasi kepada seluruh mahasiswa baru Fakultas Teknik Universitas Sangga Buana YPKP.",
  },
  {
    id: "gal-4",
    title: "PROTEKSI — Kaderisasi Bidang PSDM",
    category: "PSDM & Akademik",
    date: "Periode HMSI",
    location: "Universitas Sangga Buana YPKP Bandung",
    image: "/images/event-workshop.svg",
    caption:
      "Salah satu kegiatan kaderisasi dari Program Kerja Bidang PSDM untuk menanamkan nilai organisasi, loyalitas, dan jiwa kepemimpinan.",
    span: "wide",
  },
  {
    id: "gal-5",
    title: "SI INFO — Publikasi Digital Bidang MEDINKOM",
    category: "MEDINKOM & Media",
    date: "Rutin Mingguan",
    location: "Media Sosial @hmsi_usbypkp",
    image: "/images/event-workshop.svg",
    caption:
      "Program kerja Bidang Media Informasi dan Komunikasi (MEDINKOM) dalam menyampaikan pengumuman penting, info kampus, dan konten edukatif SI.",
  },
  {
    id: "gal-6",
    title: "Studi Banding — Kolaborasi Eksternal HUMAS",
    category: "HUMAS & Eksternal",
    date: "Periode HMSI",
    location: "Mitra Himpunan Eksternal",
    image: "/images/event-seminar.jpg",
    caption:
      "Program kerja Bidang Hubungan Masyarakat (HUMAS) dalam menjalin silaturahmi, bertukar wawasan, dan memperluas jejaring himpunan mahasiswa.",
  },
];
