export type ProgramStatus = "Akan Datang" | "Berjalan" | "Terlaksana";

export interface Program {
  id: string;
  title: string;
  bidang: string;
  category: string;
  status: ProgramStatus;
  date: string;
  location: string;
  quota: string;
  image: string;
  summary: string;
  description: string;
  highlights: string[];
  registrationOpen: boolean;
}

export const programs: Program[] = [
  // PSDM (5 Proker)
  {
    id: "psdm-workshop",
    title: "Workshop Pengembangan Soft Skill & Hard Skill SI",
    bidang: "PSDM",
    category: "Sub Bidang Pendidikan",
    status: "Akan Datang",
    date: "Periode 2026–2027",
    location: "Lab Komputer & Auditorium USB YPKP Bandung",
    quota: "Mahasiswa Sistem Informasi",
    image: "/images/event-workshop.svg",
    summary:
      "Pelatihan pengembangan soft skill dan hard skill mahasiswa SI seperti teknologi, desain, dan kepemimpinan.",
    description:
      "Diselenggarakan oleh Bidang PSDM (Sub Bidang Pendidikan) untuk meningkatkan kompetensi praktis mahasiswa Sistem Informasi agar siap bersaing di dunia kerja dan industri digital.",
    highlights: [
      "Materi aplikatif teknologi, desain, dan kepemimpinan",
      "Kolaborasi dengan dosen, alumni, dan praktisi",
      "Sertifikat pelatihan resmi HMSI USB YPKP",
    ],
    registrationOpen: true,
  },
  {
    id: "psdm-kaderisasi",
    title: "Kaderisasi & PROTEKSI (Mabim & Magang)",
    bidang: "PSDM",
    category: "Sub Bidang Kaderisasi",
    status: "Berjalan",
    date: "Periode 2026–2027",
    location: "Kampus USB YPKP Bandung",
    quota: "Mahasiswa Baru & Calon Pengurus SI",
    image: "/images/hero-hmsi.jpg",
    summary:
      "Proses pembinaan anggota HMSI meliputi pemilihan panitia, Masa Bimbingan (Mabim), dan magang untuk menyiapkan calon pengurus berkualitas.",
    description:
      "Rangkaian kaderisasi terstruktur oleh Sub Bidang Kaderisasi PSDM untuk menanamkan nilai organisasi, loyalitas, karakter pemimpin, dan menjaga kesinambungan regenerasi HMSI.",
    highlights: [
      "Pemilihan panitia, Masa Bimbingan (Mabim), dan program magang",
      "Penanaman nilai PD/PRT, GBHPK, dan solidaritas angkatan",
      "Mencetak kader berkomitmen tinggi bagi HMSI",
    ],
    registrationOpen: true,
  },
  {
    id: "psdm-mubes",
    title: "MUBES (Musyawarah Besar) HMSI",
    bidang: "PSDM",
    category: "Musyawarah Organisasi",
    status: "Akan Datang",
    date: "Akhir Periode 2026–2027",
    location: "Auditorium USB YPKP Bandung",
    quota: "Seluruh Anggota HMSI",
    image: "/images/event-seminar.jpg",
    summary:
      "Forum tertinggi untuk evaluasi kepengurusan dan menentukan kebijakan besar serta arah organisasi HMSI.",
    description:
      "Musyawarah Besar menjadi forum demokratis tertinggi di HMSI USB YPKP Bandung dalam mengevaluasi LPJ kepengurusan, menyempurnakan PD/PRT & GBHPK, serta menetapkan estafet kepemimpinan.",
    highlights: [
      "Laporan Pertanggungjawaban seluruh 5 Bidang",
      "Penetapan arah kebijakan dan regenerasi Walikota Mahasiswa",
      "Terbuka untuk seluruh keluarga besar mahasiswa SI",
    ],
    registrationOpen: false,
  },
  {
    id: "psdm-mblb",
    title: "MBLB & Pembinaan Loyalitas Organisasi",
    bidang: "PSDM",
    category: "Sub Bidang Kaderisasi",
    status: "Akan Datang",
    date: "Periode 2026–2027",
    location: "Student Center USB YPKP Bandung",
    quota: "Anggota & Pengurus HMSI",
    image: "/images/event-seminar.jpg",
    summary:
      "Kegiatan pembinaan dan pelatihan dasar untuk meningkatkan loyalitas dan jiwa organisasi anggota HMSI.",
    description:
      "Memperkuat komitmen berorganisasi, pemahaman konstitusi himpunan, serta soliditas internal pengurus HMSI USB YPKP Bandung.",
    highlights: [
      "Penguatan loyalitas dan jiwa kepemimpinan organisasi",
      "Pemahaman nilai sejarah dan konstitusi HMSI",
      "Ruang konsolidasi lintas angkatan",
    ],
    registrationOpen: false,
  },
  {
    id: "psdm-rapat-triwulan",
    title: "Rapat Triwulan Evaluasi Kepengurusan",
    bidang: "PSDM",
    category: "Sub Bidang Rumah Tangga",
    status: "Berjalan",
    date: "Setiap 3 Bulan (2026–2027)",
    location: "Student Center Lt. 3 USB YPKP Bandung",
    quota: "38 Pengurus HMSI",
    image: "/images/hero-hmsi.jpg",
    summary:
      "Rapat evaluasi setiap tiga bulan untuk memantau progres program kerja, kinerja, dan keharmonisan kepengurusan.",
    description:
      "Dikelola oleh Sub Bidang Rumah Tangga PSDM bersama BPH untuk meninjau capaian parameter keberhasilan GBHPK di masing-masing bidang dan menyelesaikan kendala internal.",
    highlights: [
      "Evaluasi progres 5 Bidang setiap 3 bulan",
      "Monitoring kinerja & kedisiplinan pengurus",
      "Penyelarasan agenda dan mediasi kendala internal",
    ],
    registrationOpen: false,
  },

  // HUMAS (3 Proker)
  {
    id: "humas-dies-natalis",
    title: "Dies Natalis HMSI USB YPKP Bandung",
    bidang: "HUMAS",
    category: "Sub Bidang Internal & Eksternal",
    status: "Akan Datang",
    date: "19 Februari 2027",
    location: "Universitas Sangga Buana YPKP Bandung",
    quota: "Seluruh Keluarga Besar SI & Alumni",
    image: "/images/event-hackathon.svg",
    summary:
      "Perayaan hari lahir HMSI (19 Februari 2022) untuk menguatkan solidaritas dan menumbuhkan rasa bangga terhadap himpunan.",
    description:
      "Momentum tahunan memperingati berdirinya HMSI USB YPKP Bandung melalui kebersamaan mahasiswa aktif, pengurus, dosen, alumni, serta tamu undangan lintas himpunan.",
    highlights: [
      "Memperingati hari berdiri HMSI 19 Februari 2022",
      "Reuni silaturahmi lintas angkatan & alumni SI",
      "Apresiasi karya dan kontribusi mahasiswa",
    ],
    registrationOpen: true,
  },
  {
    id: "humas-sosialisasi-maba",
    title: "Sosialisasi & Adaptasi Maba (OFATEK)",
    bidang: "HUMAS",
    category: "Sub Bidang Internal",
    status: "Terlaksana",
    date: "Awal Semester 2026",
    location: "Fakultas Teknik USB YPKP Bandung",
    quota: "Mahasiswa Baru Sistem Informasi",
    image: "/images/event-seminar.jpg",
    summary:
      "Membantu mahasiswa baru mengenal lingkungan kampus, Prodi Sistem Informasi, dan Himpunan HMSI agar cepat beradaptasi.",
    description:
      "Bagian dari pengenalan organisasi mahasiswa Fakultas Teknik (OFATEK) agar mahasiswa baru Sistem Informasi merasa disambut, memahami alur perkuliahan, dan mengenal 5 Bidang HMSI.",
    highlights: [
      "Pengenalan Prodi SI & ekosistem HMSI kepada Maba",
      "Pendampingan adaptasi lingkungan Fakultas Teknik",
      "Membangun kedekatan sejak hari pertama kuliah",
    ],
    registrationOpen: false,
  },
  {
    id: "humas-ulin-bareng",
    title: "Ulin Bareng SI & Studi Banding",
    bidang: "HUMAS",
    category: "Sub Bidang Internal & Eksternal",
    status: "Akan Datang",
    date: "Periode 2026–2027",
    location: "Bandung & Mitra Himpunan Eksternal",
    quota: "Mahasiswa SI & Pengurus HMSI",
    image: "/images/hero-hmsi.jpg",
    summary:
      "Kegiatan rekreasi bersama mahasiswa SI untuk mempererat silaturahmi tanpa sekat angkatan serta studi banding lintas himpunan.",
    description:
      "Memadukan keakraban internal mahasiswa Sistem Informasi (Ulin Bareng SI) dan kolaborasi eksternal melalui studi banding dengan himpunan mahasiswa dari universitas lain.",
    highlights: [
      "Mengurangi sekat antar angkatan mahasiswa SI",
      "Tukar wawasan tata kelola organisasi lintas kampus",
      "Memperluas jejaring eksternal HMSI",
    ],
    registrationOpen: true,
  },

  // BEKRAF (2 Proker)
  {
    id: "bekraf-kemeja-si",
    title: "Pengadaan Kemeja SI",
    bidang: "BEKRAF",
    category: "Sub Bidang Ekonomi & Kreatif",
    status: "Berjalan",
    date: "Periode 2026–2027",
    location: "Sekretariat HMSI / Pre-Order Online",
    quota: "Terbuka untuk Mahasiswa SI",
    image: "/images/event-hackathon.svg",
    summary:
      "Pengadaan kemeja khas Sistem Informasi sebagai identitas dan simbol kebanggaan mahasiswa SI USB YPKP.",
    description:
      "Dikelola oleh Bidang Ekonomi Kreatif (BEKRAF) dengan desain eksklusif, kualitas bahan nyaman, serta pelaporan keuangan bidang yang transparan untuk mendukung kemandirian finansial himpunan.",
    highlights: [
      "Desain resmi identitas mahasiswa Sistem Informasi",
      "Pengelolaan produksi & distribusi oleh tim BEKRAF",
      "Mendukung kemandirian pendanaan kegiatan HMSI",
    ],
    registrationOpen: true,
  },
  {
    id: "bekraf-pdh-si",
    title: "Pembuatan & Pengelolaan PDH SI",
    bidang: "BEKRAF",
    category: "Sub Bidang Kreatif",
    status: "Berjalan",
    date: "Periode 2026–2027",
    location: "Student Center Lt. 3 USB YPKP Bandung",
    quota: "Pengurus & Anggota HMSI",
    image: "/images/event-workshop.svg",
    summary:
      "Pembuatan dan pengelolaan Pakaian Dinas Harian (PDH) SI untuk menunjang kegiatan resmi HMSI.",
    description:
      "Pakaian Dinas Harian (PDH) menjadi atribut resmi pengurus HMSI USB YPKP Bandung dalam setiap agenda formal, audiensi, studi banding, maupun kegiatan eksternal.",
    highlights: [
      "Atribut identitas resmi pengurus HMSI 2026–2027",
      "Standar bordir logo resmi HMSI & USB YPKP",
      "Koordinasi ukuran dan distribusi terstruktur",
    ],
    registrationOpen: true,
  },

  // BKS (4 Proker)
  {
    id: "bks-si-berbagi",
    title: "SI Berbagi (2 Kali dalam 1 Periode)",
    bidang: "BKS",
    category: "Kepedulian Sosial",
    status: "Akan Datang",
    date: "2x Pelaksanaan (2026–2027)",
    location: "Wilayah Bandung & Sekitar Kampus",
    quota: "Terbuka untuk Mahasiswa SI & Donatur",
    image: "/images/hero-hmsi.jpg",
    summary:
      "Program berbagi bantuan dan kegiatan sosial yang dilaksanakan dua kali selama satu periode kepengurusan.",
    description:
      "Inisiatif Bidang Kepedulian Sosial (BKS) dalam menyalurkan kepedulian nyata mahasiswa Sistem Informasi kepada masyarakat yang membutuhkan secara rutin dua kali dalam satu periode.",
    highlights: [
      "Penyaluran bantuan sosial dua kali dalam satu periode",
      "Open donasi transparan bagi civitas & masyarakat",
      "Menumbuhkan rasa empati dan solidaritas sosial",
    ],
    registrationOpen: true,
  },
  {
    id: "bks-si-peduli-ramadan",
    title: "SI Peduli (Bulan Ramadan) & Baksos Bukber Anak Panti",
    bidang: "BKS",
    category: "Kepedulian Sosial",
    status: "Akan Datang",
    date: "Bulan Ramadan 2027",
    location: "Panti Asuhan & Sekitar Bandung",
    quota: "Terbuka untuk Seluruh Mahasiswa SI",
    image: "/images/event-seminar.jpg",
    summary:
      "Kegiatan sosial khusus Ramadan berupa SI Peduli, bakti sosial, dan buka puasa bersama anak panti asuhan.",
    description:
      "Menggabungkan semangat berbagi di bulan Ramadan melalui aksi SI Peduli serta bakti sosial dan buka puasa bersama anak panti guna mempererat hubungan sosial dan nilai kemanusiaan.",
    highlights: [
      "Santunan, paket sembako, dan buka puasa bersama anak panti",
      "Kolaborasi panitia lintas angkatan Sistem Informasi",
      "Wujud nyata pengabdian masyarakat mahasiswa SI",
    ],
    registrationOpen: true,
  },
  {
    id: "bks-aspek-sosial-jumsih",
    title: "Aksi Sosial Masyarakat & Agenda Rutin Jumsih",
    bidang: "BKS",
    category: "Kepedulian Sosial",
    status: "Berjalan",
    date: "Rutin Periode 2026–2027",
    location: "Lingkungan Kampus USB YPKP & Sekitar",
    quota: "Seluruh Pengurus & Anggota HMSI",
    image: "/images/hero-hmsi.jpg",
    summary:
      "Kegiatan sosial memperbaiki aspek sosial masyarakat serta pelaksanaan rutin Jumat Bersih (Jumsih) di lingkungan kampus.",
    description:
      "Sesuai arahan GBHPK BKS, kegiatan kepedulian sosial digerakkan secara konsisten melalui gotong royong, agenda Jumsih rutin, dan pemberdayaan lingkungan tanpa memberatkan anggota.",
    highlights: [
      "Pelaksanaan agenda rutin Jumsih (Jumat Bersih)",
      "Membangun lingkungan kampus yang aman, bersih, dan inklusif",
      "Memperkuat budaya gotong royong pengurus",
    ],
    registrationOpen: true,
  },

  // MEDINKOM (4 Proker)
  {
    id: "medinkom-si-post",
    title: "SI Post & SI Now / SI Info / SI Tips",
    bidang: "MEDINKOM",
    category: "Sub Bidang Desain & Informasi",
    status: "Berjalan",
    date: "Rutin Mingguan (2026–2027)",
    location: "Instagram @hmsi_usbypkp & Website HMSI",
    quota: "Publik & Mahasiswa SI",
    image: "/images/event-workshop.svg",
    summary:
      "Publikasi rutin konten edukasi SI, motivasi, berita terkini (SI Now), pengumuman (SI Info), dan tips kuliah & teknologi (SI Tips).",
    description:
      "Program unggulan Bidang MEDINKOM untuk membangun citra positif HMSI sebagai himpunan yang aktif, informatif, dan bermanfaat melalui visual konsisten dan narasi yang aktual.",
    highlights: [
      "SI Post: Edukasi Sistem Informasi & motivasi mahasiswa",
      "SI Now, SI Info, SI Tips: Informasi aktual, event, dan tips kuliah",
      "Desain visual profesional & konsisten dari Sub Bidang Desain",
    ],
    registrationOpen: false,
  },
  {
    id: "medinkom-pdd-interaksi",
    title: "Publikasi, Dokumentasi & SI Paling Interaksi",
    bidang: "MEDINKOM",
    category: "Sub Bidang Desain & Informasi",
    status: "Berjalan",
    date: "Rutin Periode 2026–2027",
    location: "Media Sosial @hmsi_usbypkp & Arsip Digital",
    quota: "Seluruh Mahasiswa & Publik",
    image: "/images/event-hackathon.svg",
    summary:
      "Pengelolaan dokumentasi foto/video arsip setiap kegiatan HMSI serta konten interaktif (polling, QnA, challenge, kuis).",
    description:
      "Memastikan seluruh kegiatan HMSI terdokumentasi rapi, terarsip dengan baik, sekaligus meningkatkan engagement media sosial melalui program kreatif SI Paling Interaksi dan kerja sama MoU media partner.",
    highlights: [
      "Dokumentasi foto/video & arsip resmi tiap kegiatan HMSI",
      "SI Paling Interaksi: Polling, QnA, kuis & challenge kreatif",
      "Administrasi MoU & kolaborasi media partner eksternal",
    ],
    registrationOpen: false,
  },
];
