export type AspirationCategory =
  | "Akademik"
  | "Fasilitas Kampus"
  | "Internal HMSI"
  | "Kemahasiswaan & Sosial"
  | "Lainnya";

export type AspirationStatus = "Diterima" | "Diproses" | "Selesai";

export interface PublicAspiration {
  id: string;
  ticketCode: string;
  category: AspirationCategory;
  title: string;
  summary: string;
  date: string;
  status: AspirationStatus;
  response: string;
  anonymous: boolean;
  senderLabel: string;
  isVisible: boolean;
}

export const initialPublicAspirations: PublicAspiration[] = [
  {
    id: "asp-1",
    ticketCode: "ASP-2026-012",
    category: "Akademik",
    title: "Usulan workshop persiapan praktik pengembangan web & basis data",
    summary:
      "Mahasiswa Sistem Informasi berharap ada pelatihan praktis rutin yang membantu pendalaman mata kuliah dan portofolio sebelum magang.",
    date: "14 November 2026",
    status: "Selesai",
    response:
      "Sudah diakomodasi oleh Bidang PSDM (Sub Bidang Pendidikan) melalui agenda Pelatihan & Workshop Pengembangan Kompetensi SI bulan Desember 2026.",
    anonymous: true,
    senderLabel: "Mahasiswa SI (Anonim)",
    isVisible: true,
  },
  {
    id: "asp-2",
    ticketCode: "ASP-2026-019",
    category: "Internal HMSI",
    title: "Informasi jadwal kegiatan himpunan agar dipublikasikan lebih awal",
    summary:
      "Agar mahasiswa kelas reguler maupun karyawan dapat mengatur jadwal kehadiran dengan lebih leluasa.",
    date: "19 November 2026",
    status: "Diproses",
    response:
      "Bidang MEDINKOM bersama HUMAS sedang menstandarkan kalender publikasi minimal H-7 sebelum pelaksanaan kegiatan.",
    anonymous: false,
    senderLabel: "Mahasiswa SI USB YPKP",
    isVisible: true,
  },
  {
    id: "asp-3",
    ticketCode: "ASP-2026-024",
    category: "Kemahasiswaan & Sosial",
    title: "Kolaborasi penggalangan dana sosial & Jumsih lintas angkatan",
    summary:
      "Melibatkan mahasiswa baru dan senior secara bersama dalam agenda bakti sosial agar makin akrab dan solid.",
    date: "22 November 2026",
    status: "Diterima",
    response:
      "Masukan diterima dengan baik oleh Bidang BKS dan Sub Bidang Internal HUMAS untuk dimasukkan dalam rencana bakti sosial berikutnya.",
    anonymous: true,
    senderLabel: "Mahasiswa SI (Anonim)",
    isVisible: true,
  },
];
