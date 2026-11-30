import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "HMSI — Himpunan Mahasiswa Sistem Informasi USB YPKP Bandung",
    short_name: "HMSI USB YPKP",
    description:
      "Website resmi, portal absensi, program kerja, galeri, notifikasi pengumuman, dan kotak aspirasi Himpunan Mahasiswa Sistem Informasi Universitas Sangga Buana YPKP Bandung.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f3efff",
    theme_color: "#6d28d9",
    orientation: "portrait",
    categories: ["education", "productivity", "social"],
    icons: [
      {
        src: "/images/logo-hmsi.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/images/logo-hmsi.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/images/logo-hmsi.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      {
        name: "Portal Pengurus",
        short_name: "Portal",
        description: "Buka portal absensi dan pengelolaan HMSI",
        url: "/portal",
      },
      {
        name: "Program Kerja",
        short_name: "Proker",
        description: "Lihat jadwal dan pendaftaran program kerja",
        url: "/proker",
      },
      {
        name: "Kotak Aspirasi",
        short_name: "Aspirasi",
        description: "Kirim aspirasi untuk mahasiswa SI",
        url: "/aspirasi",
      },
    ],
  };
}
