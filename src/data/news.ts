export type NewsCategory = "Kegiatan" | "Prestasi" | "Teknologi & SI" | "Pengumuman";

export interface NewsArticle {
  slug: string;
  title: string;
  category: NewsCategory;
  date: string;
  readTime: string;
  author: string;
  image: string;
  excerpt: string;
  tags: string[];
  content: string[];
}

export const newsArticles: NewsArticle[] = [
  {
    slug: "pengesahan-gbhpk-hmsi-usb-ypkp-periode-2026-2027",
    title: "GBHPK HMSI USB YPKP Bandung Periode 2026–2027 Resmi Disahkan sebagai Haluan Kerja 5 Bidang",
    category: "Pengumuman",
    date: "5 Oktober 2026",
    readTime: "4 menit baca",
    author: "Bidang MEDINKOM",
    image: "/images/hero-hmsi.jpg",
    excerpt:
      "Garis Besar Haluan Program Kerja periode 2026–2027 menetapkan lima bidang kerja utama: PSDM, BKS, HUMAS, BEKRAF, dan MEDINKOM.",
    tags: ["GBHPK", "HMSI USB YPKP", "Periode 2026-2027"],
    content: [
      "Himpunan Mahasiswa Sistem Informasi (HMSI) Universitas Sangga Buana YPKP Bandung secara resmi mengesahkan Garis Besar Haluan Program Kerja (GBHPK) Periode 2026–2027 di Bandung pada 5 Oktober 2026 oleh Walikota Mahasiswa Jurusan Sistem Informasi, Muhammad Gilar Reza Pahlevy.",
      "GBHPK ini berlandaskan pada Peraturan Dasar dan Peraturan Rumah Tangga (PD/PRT) HMSI USB YPKP Bandung dan menjadi pedoman sinergis seluruh pengurus untuk mewujudkan himpunan yang progresif, inklusif, inovatif, serta aktif di bidang akademik maupun non-akademik.",
      "Dalam pelaksanaannya, seluruh arah program kerja diimplementasikan ke dalam lima bidang strategis: Bidang Pengembangan Sumber Daya Manusia (PSDM), Bidang Kepedulian Sosial (BKS), Bidang Hubungan Masyarakat (HUMAS), Bidang Ekonomi Kreatif (BEKRAF), serta Bidang Media Informasi dan Komunikasi (MEDINKOM).",
      "Melalui koordinasi yang erat antar bidang dan partisipasi aktif seluruh pengurus, HMSI USB YPKP Bandung menargetkan lahirnya kader-kader unggul yang mampu mengaktualisasikan potensinya di dalam kampus maupun di tengah masyarakat.",
    ],
  },
  {
    slug: "psdm-dorong-pengembangan-akademik-dan-kaderisasi-berkelanjutan",
    title: "Bidang PSDM Fokuskan Tiga Sub Bidang: Kaderisasi, Pendidikan, dan Rumah Tangga",
    category: "Kegiatan",
    date: "18 Oktober 2026",
    readTime: "3 menit baca",
    author: "Sub Bidang Informasi MEDINKOM",
    image: "/images/event-workshop.svg",
    excerpt:
      "Sinergi tiga sub bidang PSDM dirancang untuk mengawal regenerasi, meningkatkan prestasi akademik SI, serta menjaga keharmonisan internal pengurus.",
    tags: ["PSDM", "Kaderisasi", "Pendidikan"],
    content: [
      "Bidang Pengembangan Sumber Daya Manusia (PSDM) HMSI USB YPKP Bandung memulai periode 2026–2027 dengan memantapkan peran tiga sub bidang utamanya: Kaderisasi, Pendidikan, dan Rumah Tangga.",
      "Sub Bidang Kaderisasi berfokus pada pengenalan anggota baru dan penanaman nilai-nilai organisasi agar regenerasi kepengurusan berjalan berkesinambungan. Sementara itu, Sub Bidang Pendidikan merancang pelatihan, seminar, dan workshop bersama dosen serta praktisi industri guna memperkuat hard skills dan soft skills mahasiswa Sistem Informasi.",
      "Di sisi operasional internal, Sub Bidang Rumah Tangga hadir mengawal evaluasi kinerja, kedisiplinan, serta mediasi agar suasana kerja himpunan tetap harmonis dan solid sepanjang masa kepengurusan.",
    ],
  },
  {
    slug: "bks-galakkan-agenda-rutin-jumsih-dan-aksi-peduli-sosial",
    title: "Bidang Kepedulian Sosial (BKS) Galakkan Agenda Rutin Jumsih dan Aksi Gotong Royong",
    category: "Kegiatan",
    date: "2 November 2026",
    readTime: "3 menit baca",
    author: "Bidang BKS & MEDINKOM",
    image: "/images/hero-hmsi.jpg",
    excerpt:
      "Menumbuhkan empati dan solidaritas mahasiswa Sistem Informasi melalui aksi nyata yang konsisten dan bermanfaat bagi lingkungan sekitar kampus.",
    tags: ["BKS", "Jumsih", "Pengabdian Masyarakat"],
    content: [
      "Sebagai wujud nyata pengabdian mahasiswa terhadap lingkungan sekitar, Bidang Kepedulian Sosial (BKS) HMSI USB YPKP Bandung menginisiasi pelaksanaan rutin agenda Jumat Bersih (Jumsih) dan persiapan kegiatan bakti sosial periode 2026–2027.",
      "Sesuai arahan GBHPK, kegiatan kepedulian sosial tidak harus selalu berupa acara besar yang memberatkan anggota, melainkan aksi berkelanjutan yang menumbuhkan rasa kebersamaan, empati, dan kepedulian nyata.",
      "Ke depan, BKS juga merancang program bantuan sosial dan pemberdayaan masyarakat di sekitar wilayah Bandung guna menghadirkan lingkungan yang aman, damai, dan inklusif.",
    ],
  },
  {
    slug: "humas-perkuat-relasi-alumni-dan-jejaring-eksternal",
    title: "Bidang HUMAS Perluas Jejaring Eksternal dan Pererat Komunikasi Bersama Alumni SI",
    category: "Kegiatan",
    date: "11 November 2026",
    readTime: "4 menit baca",
    author: "Bidang HUMAS",
    image: "/images/event-seminar.jpg",
    excerpt:
      "Melalui Sub Bidang Internal dan Eksternal, HUMAS membangun jembatan komunikasi strategis antara anggota, alumni, himpunan lain, dan dunia industri.",
    tags: ["HUMAS", "Alumni", "Kolaborasi"],
    content: [
      "Bidang Hubungan Masyarakat (HUMAS) HMSI USB YPKP Bandung terus memperluas kolaborasi lintas pihak melalui peran terpadu Sub Bidang Internal dan Sub Bidang Eksternal.",
      "Sub Bidang Internal menjaga keharmonisan komunikasi antar pengurus, anggota aktif, serta mempererat ikatan dengan jaringan alumni Sistem Informasi USB YPKP. Sementara Sub Bidang Eksternal aktif menjalin relasi dengan himpunan mahasiswa lintas universitas, komunitas profesional, dan mitra perusahaan.",
      "Sinergi bersama Bidang MEDINKOM juga terus diperkuat untuk memastikan setiap publikasi menjaga reputasi dan citra positif HMSI di tingkat kampus, regional, maupun nasional.",
    ],
  },
  {
    slug: "bekraf-luncurkan-inisiatif-wirausaha-kreatif-transparan",
    title: "Bidang BEKRAF Dorong Kemandirian Finansial HMSI Lewat Produk Kreatif & Tata Kelola Transparan",
    category: "Teknologi & SI",
    date: "17 November 2026",
    readTime: "4 menit baca",
    author: "Bidang BEKRAF",
    image: "/images/event-hackathon.svg",
    excerpt:
      "Kolaborasi Sub Bidang Ekonomi dan Sub Bidang Kreatif membuka ruang praktik wirausaha sekaligus memperkuat pendanaan program himpunan.",
    tags: ["BEKRAF", "Kewirausahaan", "Ekonomi Kreatif"],
    content: [
      "Bidang Ekonomi Kreatif (BEKRAF) HMSI USB YPKP Bandung menggabungkan potensi bisnis dan kreativitas anggota melalui kerja sama Sub Bidang Ekonomi dan Sub Bidang Kreatif.",
      "Berbagai inisiatif seperti desain dan penjualan merchandise resmi, bazar mahasiswa, serta layanan konten kreatif dirancang untuk menciptakan sumber pendanaan yang stabil tanpa membebani anggota.",
      "Seluruh aktivitas penjualan dan pembukuan diawasi langsung oleh Kepala Bidang BEKRAF dengan pelaporan berkala yang transparan dan akuntabel kepada pimpinan serta seluruh anggota HMSI.",
    ],
  },
  {
    slug: "peran-mahasiswa-sistem-informasi-dalam-transformasi-digital",
    title: "Peran Strategis Mahasiswa Sistem Informasi Menjembatani Kebutuhan Bisnis & Teknologi",
    category: "Prestasi",
    date: "23 November 2026",
    readTime: "5 menit baca",
    author: "Sub Bidang Informasi MEDINKOM",
    image: "/images/event-seminar.jpg",
    excerpt:
      "Mengasah kombinasi literasi sistem, analisis proses bisnis, dan komunikasi efektif sebagai bekal utama lulusan Sistem Informasi USB YPKP Bandung.",
    tags: ["Sistem Informasi", "Karier", "Teknologi"],
    content: [
      "Di tengah percepatan digitalisasi organisasi dan bisnis, mahasiswa Sistem Informasi memiliki posisi strategis sebagai penghubung antara kebutuhan manajemen dengan solusi teknologi yang tepat guna.",
      "Aktif berorganisasi di HMSI melalui lima bidang kerja memberikan laboratorium nyata bagi mahasiswa untuk melatih kepemimpinan, manajemen proyek, komunikasi publik, kewirausahaan, hingga kepekaan sosial.",
      "Dengan menyeimbangkan prestasi akademik, kelulusan tepat waktu, serta kontribusi nyata di himpunan, mahasiswa Sistem Informasi USB YPKP Bandung siap bersaing dan memberi dampak di industri maupun masyarakat.",
    ],
  },
];

export function getArticleBySlug(slug: string): NewsArticle | undefined {
  return newsArticles.find((article) => article.slug === slug);
}
