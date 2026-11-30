import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "HMSI — Himpunan Mahasiswa Sistem Informasi USB YPKP Bandung",
    short_name: "HMSI USB YPKP",
    description:
      "Website resmi, portal absensi, program kerja, galeri, dan kotak aspirasi Himpunan Mahasiswa Sistem Informasi Universitas Sangga Buana YPKP Bandung.",
    start_url: "/",
    display: "standalone",
    background_color: "#f3efff",
    theme_color: "#f3efff",
    orientation: "portrait",
    icons: [
      {
        src: "/images/logo-hmsi.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
    ],
  };
}
