export interface SubBidang {
  name: string;
  leaderName: string;
  leaderNpp: string;
  pengertian: string;
  tugas: string[];
  tujuan: string[];
}

export interface BidangMember {
  name: string;
  jabatan: string;
  npm: string;
  npp: string;
}

export interface Bidang {
  id: string;
  code: string;
  name: string;
  shortName: string;
  abbreviation: string;
  tagline: string;
  pendahuluan: string;
  kabidTitle: string;
  kabidName: string;
  kabidNpm: string;
  kabidNpp: string;
  kabidDescription: string;
  kabidTugas: string[];
  kabidTujuan?: string[];
  icon: "crown" | "users" | "heart" | "handshake" | "briefcase" | "megaphone";
  subBidang: SubBidang[];
  staff: BidangMember[];
  parameterKeberhasilan: string;
  keterangan?: string;
}

export const bidangList: Bidang[] = [
  {
    id: "bph",
    code: "BPH-00",
    name: "Badan Pengurus Harian (Pimpinan Inti)",
    shortName: "BPH",
    abbreviation: "BPH (Pimpinan)",
    tagline:
      "Walikota Mahasiswa (Ketua Himpunan), Wakil Walikota, Sekretaris Umum, dan Bendahara Umum HMSI periode 2026–2027.",
    pendahuluan:
      "Badan Pengurus Harian (BPH) merupakan jajaran pimpinan inti Himpunan Mahasiswa Sistem Informasi (HMSI) USB YPKP Bandung berdasarkan SK No. 007/WALMA/SKep/HMSI-USBYPKP/X/2026 yang mengarahkan kebijakan strategis, administrasi kesekretariatan, pengelolaan keuangan, dan sinergi seluruh 5 bidang kerja.",
    kabidTitle: "Walikota Mahasiswa (Ketua Himpunan)",
    kabidName: "Muhammad Gilar Reza Pahlevy",
    kabidNpm: "-",
    kabidNpp: "1.3.24.05.10",
    kabidDescription:
      "Pimpinan tertinggi eksekutif HMSI USB YPKP Bandung yang bertanggung jawab atas arah gerak organisasi, representasi internal & eksternal, serta ketercapaian GBHPK periode 2026–2027.",
    kabidTugas: [
      "Memimpin, mengoordinasikan, dan mengawasi seluruh jajaran pengurus dan 5 bidang kerja HMSI.",
      "Menetapkan kebijakan strategis organisasi berdasarkan PD/PRT dan GBHPK 2026–2027.",
      "Mewakili HMSI dalam forum kemahasiswaan, fakultas, universitas, maupun mitra eksternal.",
      "Memimpin rapat pleno pengurus dan evaluasi capaian program kerja secara berkala.",
    ],
    kabidTujuan: [
      "Mewujudkan tata kelola himpunan yang progresif, inklusif, transparan, dan berdampak nyata.",
      "Menjaga stabilitas, soliditas, dan sinergi antar bidang di lingkungan HMSI USB YPKP Bandung.",
    ],
    icon: "crown",
    subBidang: [
      {
        name: "Wakil Walikota Mahasiswa",
        leaderName: "Muhammad Rizki Hidayatullah",
        leaderNpp: "1.3.24.05.04",
        pengertian:
          "Mendampingi Walikota Mahasiswa dalam mengoordinasikan pelaksanaan program kerja seluruh bidang serta menjaga efektivitas operasional internal himpunan.",
        tugas: [
          "Membantu Walikota Mahasiswa dalam mengawasi progres dan kendala di 5 bidang kerja.",
          "Mewakili Walikota Mahasiswa apabila berhalangan hadir dalam agenda internal maupun eksternal.",
          "Menjembatani komunikasi lintas bidang agar program kerja berjalan terpadu.",
        ],
        tujuan: [
          "Memastikan seluruh agenda dan program kerja berjalan tepat waktu sesuai target GBHPK.",
          "Memperkuat koordinasi internal dan soliditas pengurus.",
        ],
      },
      {
        name: "Sekretaris Umum",
        leaderName: "Fadhiil Muhammad",
        leaderNpp: "1.3.25.06.02",
        pengertian:
          "Bertanggung jawab atas seluruh administrasi kesekretariatan, persuratan resmi, pengarsipan dokumen, notulensi rapat, dan pendataan keanggotaan HMSI.",
        tugas: [
          "Mengelola surat masuk, surat keluar, SK kepengurusan, proposal, dan LPJ himpunan.",
          "Menyusun notulensi rapat, daftar hadir pengurus, dan arsip dokumen organisasi.",
          "Menjaga kerapian standar administrasi di seluruh bidang kerja.",
        ],
        tujuan: [
          "Mewujudkan administrasi organisasi yang tertib, rapi, dan terdokumentasi dengan baik.",
          "Memudahkan akses arsip resmi bagi keberlanjutan kepengurusan berikutnya.",
        ],
      },
      {
        name: "Bendahara Umum",
        leaderName: "Ariena Amarantha",
        leaderNpp: "1.3.25.06.07",
        pengertian:
          "Bertanggung jawab atas perencanaan anggaran, pencatatan arus kas, pengelolaan iuran pengurus, serta pelaporan keuangan himpunan secara transparan.",
        tugas: [
          "Menyusun rencana anggaran belanja organisasi (RABO) bersama seluruh bidang.",
          "Mencatat dan memverifikasi seluruh pemasukan, pengeluaran, dan bukti transaksi himpunan.",
          "Menyampaikan laporan keuangan berkala secara akuntabel kepada pengurus dan anggota.",
        ],
        tujuan: [
          "Menjaga kesehatan dan kemandirian finansial HMSI selama satu periode.",
          "Membangun transparansi dan akuntabilitas keuangan organisasi.",
        ],
      },
    ],
    staff: [
      {
        name: "Muhammad Gilar Reza Pahlevy",
        jabatan: "Walikota Mahasiswa (Ketua Himpunan)",
        npm: "-",
        npp: "1.3.24.05.10",
      },
      {
        name: "Muhammad Rizki Hidayatullah",
        jabatan: "Wakil Walikota Mahasiswa",
        npm: "2116241006",
        npp: "1.3.24.05.04",
      },
      {
        name: "Fadhiil Muhammad",
        jabatan: "Sekretaris Umum",
        npm: "2116251035",
        npp: "1.3.25.06.02",
      },
      {
        name: "Ariena Amarantha",
        jabatan: "Bendahara Umum",
        npm: "2116251016",
        npp: "1.3.25.06.07",
      },
    ],
    parameterKeberhasilan:
      "Terlaksananya seluruh program kerja 5 bidang secara selaras, tertibnya administrasi kesekretariatan, serta tersajinya laporan keuangan dan pertanggungjawaban periode 2026–2027 secara transparan.",
  },
  {
    id: "psdm",
    code: "BID-01",
    name: "Bidang Pengembangan Sumber Daya Manusia",
    shortName: "PSDM",
    abbreviation: "PSDM",
    tagline:
      "Mengelola SDM, menyalurkan minat bakat, membentuk kader unggul, dan menjaga keharmonisan internal HMSI.",
    pendahuluan:
      "Bidang Pengembangan Sumber Daya Manusia adalah bidang dalam kepengurusan HMSI USB YPKP Bandung yang bertujuan mengelola sumber daya manusia di HMSI, mengembangkan minat dan bakat anggota, membentuk kader-kader yang sesuai dengan keperluan HMSI, serta menjaga keharmonisan antar anggota.",
    kabidTitle: "Ketua Bidang PSDM",
    kabidName: "Fitrianing Rahayu",
    kabidNpm: "2116241024",
    kabidNpp: "1.3.24.05.12",
    kabidDescription:
      "Pemimpin yang bertanggung jawab merancang, mengimplementasikan, dan mengevaluasi program-program pengembangan untuk meningkatkan kemampuan dan keterampilan anggota bidangnya serta menjadi penghubung antara anggota dan manajemen.",
    kabidTugas: [
      "Menyusun rencana kegiatan pengembangan SDM yang sesuai dengan kebutuhan anggota.",
      "Mengoordinasikan dan melaksanakan program kerja yang sudah disusun bersama para kepala sub bidang dan anggotanya.",
      "Melakukan evaluasi terhadap pelaksanaan program dan memberikan laporan hasilnya kepada pimpinan.",
      "Memberikan saran dan rekomendasi terkait kebijakan pengembangan SDM kepada pimpinan.",
      "Berkoordinasi dengan bidang lain dalam himpunan untuk memastikan integrasi program pengembangan dengan kegiatan lainnya.",
    ],
    icon: "users",
    subBidang: [
      {
        name: "Sub Bidang Kaderisasi",
        leaderName: "Arya Mahardhika Irawan",
        leaderNpp: "1.3.25.06.03",
        pengertian:
          "Bertanggung jawab merancang, mengelola, dan mengawasi seluruh proses kaderisasi di himpunan agar berjalan sesuai visi, misi, dan nilai-nilai organisasi.",
        tugas: [
          "Merencanakan dan menyusun program kaderisasi tahunan, termasuk pengenalan anggota baru.",
          "Mengawasi pelaksanaan kegiatan kaderisasi agar setiap tahapan berjalan baik.",
          "Mengoordinasikan tim kaderisasi dan memastikan komunikasi antar anggota tim.",
          "Melakukan evaluasi hasil kaderisasi untuk perbaikan program di masa mendatang.",
        ],
        tujuan: [
          "Membentuk kader yang berkomitmen tinggi dan siap mengambil peran kepemimpinan di masa depan.",
          "Menjaga kesinambungan regenerasi kepengurusan di himpunan.",
          "Menanamkan nilai-nilai organisasi kepada anggota baru dalam kehidupan organisasi dan sosial.",
        ],
      },
      {
        name: "Sub Bidang Pendidikan",
        leaderName: "Muchamad Rizky Nur Farizal",
        leaderNpp: "1.3.24.05.16",
        pengertian:
          "Bertanggung jawab merancang dan mengelola program pengembangan akademik dan non-akademik guna meningkatkan kualitas pengetahuan dan keterampilan anggota.",
        tugas: [
          "Menyusun program kerja pengembangan akademik seperti pelatihan, seminar, dan workshop.",
          "Mengelola kegiatan yang mendukung peningkatan prestasi akademik dan profesionalisme anggota.",
          "Berkolaborasi dengan dosen, profesional industri, dan organisasi eksternal untuk pembinaan.",
          "Mengevaluasi efektivitas setiap kegiatan pendidikan untuk perbaikan berkelanjutan.",
        ],
        tujuan: [
          "Meningkatkan prestasi akademik dan penguasaan kompetensi di bidang Sistem Informasi.",
          "Membantu anggota mempersiapkan diri menuju dunia kerja melalui peningkatan soft skills dan hard skills.",
          "Memfasilitasi partisipasi anggota dalam kegiatan akademik di luar kampus.",
        ],
      },
      {
        name: "Sub Bidang Rumah Tangga",
        leaderName: "Nesya Pertiwi",
        leaderNpp: "1.3.25.06.01",
        pengertian:
          "Bertanggung jawab mengelola operasional internal himpunan, melakukan evaluasi dan penilaian kinerja anggota, serta mengatasi permasalahan internal.",
        tugas: [
          "Melakukan penilaian terhadap kinerja, kontribusi, dan kedisiplinan anggota.",
          "Menyelesaikan permasalahan internal himpunan melalui mediasi dan penyelesaian konflik.",
          "Melaporkan hasil penilaian evaluasi anggota kepada pimpinan.",
        ],
        tujuan: [
          "Meningkatkan efisiensi operasional himpunan.",
          "Mendorong peningkatan kinerja dan perkembangan anggota.",
          "Memastikan keharmonisan dan solidaritas di dalam himpunan.",
        ],
      },
    ],
    staff: [
      { name: "Denis Adrian Saputra", jabatan: "Staff Bidang PSDM", npm: "2116251034", npp: "1.3.25.06.15" },
      { name: "Kesha Ralfa Syahwaputra", jabatan: "Staff Bidang PSDM", npm: "2116241031", npp: "1.3.24.05.09" },
      { name: "Siti Haula Fauziah", jabatan: "Staff Bidang PSDM", npm: "2116251032", npp: "1.3.25.06.04" },
    ],
    parameterKeberhasilan:
      "Terselenggaranya kegiatan berkualitas yang menambah wawasan anggota, tersalurkannya minat bakat mahasiswa Sistem Informasi USB YPKP Bandung, serta terselenggaranya pola pengkaderan bagi anggota HMSI.",
    keterangan: "Kegiatan tidak terpaku pada acara-acara besar.",
  },
  {
    id: "bks",
    code: "BID-02",
    name: "Bidang Kepedulian Sosial",
    shortName: "Kepedulian Sosial",
    abbreviation: "BKS",
    tagline:
      "Menggerakkan pengabdian masyarakat, solidaritas, gotong royong, dan kepedulian sosial di dalam maupun luar kampus.",
    pendahuluan:
      "Bidang Kepedulian Sosial (BKS) adalah bidang dalam kepengurusan HMSI USB YPKP Bandung yang bertujuan membantu memperbaiki kondisi sosial serta memberikan manfaat bagi masyarakat di sekitar maupun di luar kampus melalui kegiatan pengabdian masyarakat dan gotong royong.",
    kabidTitle: "Ketua Bidang Kepedulian Sosial",
    kabidName: "Raffa Fajar Islami",
    kabidNpm: "2116241034",
    kabidNpp: "1.3.24.05.15",
    kabidDescription:
      "Bertanggung jawab atas perencanaan serta pengelolaan program-program sosial yang dirancang dan dilaksanakan untuk memberikan dampak positif bagi kesejahteraan di lingkungan organisasi maupun masyarakat.",
    kabidTugas: [
      "Menyusun program kerja yang berfokus pada kepedulian sosial.",
      "Mengembangkan dan mengimplementasikan program pemberdayaan masyarakat seperti bantuan sosial atau pelatihan keterampilan.",
      "Menyalurkan bantuan untuk kelompok masyarakat kurang mampu seperti anak yatim, lanjut usia, penyandang disabilitas, dan warga prasejahtera.",
      "Menyelenggarakan kegiatan bakti sosial di lingkungan kampus maupun di luar kampus.",
    ],
    kabidTujuan: [
      "Menumbuhkan kesadaran dan semangat solidaritas untuk membantu sesama.",
      "Memberikan manfaat nyata dan mengembangkan kemampuan sosial mahasiswa di tengah masyarakat.",
      "Menumbuhkan sikap empati kepada anggota, mahasiswa, dan masyarakat sekitar.",
      "Mendorong terciptanya lingkungan yang aman, damai, dan inklusif di dalam maupun di luar kampus.",
    ],
    icon: "heart",
    subBidang: [],
    staff: [
      { name: "Dimas Nugraha", jabatan: "Staff Bidang BKS", npm: "2116241011", npp: "1.3.24.05.22" },
      { name: "Arvi Nici Nurdin", jabatan: "Staff Bidang BKS", npm: "2116251005", npp: "1.3.25.06.20" },
      { name: "Keyzia Wivellya Azmi", jabatan: "Staff Bidang BKS", npm: "2116251004", npp: "1.3.25.06.21" },
      { name: "Aldi Surya Putra", jabatan: "Staff Bidang BKS", npm: "2116241020", npp: "1.3.24.05.19" },
      { name: "Abdu Maruf As Syayid Ibnu Salam", jabatan: "Staff Bidang BKS", npm: "2116251018", npp: "1.3.25.06.09" },
      { name: "Arij Maulana Achmad", jabatan: "Staff Bidang BKS", npm: "2116241007", npp: "1.3.24.05.11" },
    ],
    parameterKeberhasilan:
      "Tumbuhnya sikap kebersamaan, kepedulian sosial, dan gotong royong dalam membantu mengatasi masalah sosial serta menjadi wadah kontribusi positif mahasiswa untuk meningkatkan kualitas hidup masyarakat.",
    keterangan:
      "Kegiatan tidak mewajibkan acara besar yang memberatkan anggota, namun diharapkan terlaksananya agenda Jumsih (Jumat Bersih) secara rutin.",
  },
  {
    id: "humas",
    code: "BID-03",
    name: "Bidang Hubungan Masyarakat",
    shortName: "HUMAS",
    abbreviation: "HUMAS",
    tagline:
      "Menjaga koordinasi internal-eksternal, memperluas jejaring organisasi, alumni, industri, dan citra positif HMSI.",
    pendahuluan:
      "Bidang Hubungan Masyarakat (HUMAS) berperan menjamin kelancaran roda kelembagaan HMSI USB YPKP Bandung melalui koordinasi, komunikasi, dan sosialisasi dengan pihak internal maupun eksternal serta membangun citra positif organisasi di mata publik.",
    kabidTitle: "Ketua Bidang Hubungan Masyarakat",
    kabidName: "Siti Nurkholisoh",
    kabidNpm: "2116241033",
    kabidNpp: "1.3.24.05.02",
    kabidDescription:
      "Bertanggung jawab merencanakan, mengelola, dan melaksanakan komunikasi efektif antara HMSI dengan anggota, institusi lain, dan masyarakat luas dengan fokus pada penguatan citra dan kerja sama eksternal.",
    kabidTugas: [
      "Menyusun rencana kegiatan komunikasi internal dan eksternal yang mendukung tujuan himpunan.",
      "Mengatur penyampaian informasi mengenai kegiatan, kebijakan, dan isu terkait himpunan kepada publik.",
      "Membangun hubungan baik dengan lembaga lain, baik di dalam maupun di luar kampus.",
      "Mengawasi konten publikasi Bidang Medinkom di media sosial untuk memastikan citra positif himpunan.",
      "Menilai efektivitas program kehumasan dan melaporkan hasilnya kepada pimpinan.",
    ],
    icon: "handshake",
    subBidang: [
      {
        name: "Sub Bidang Internal",
        leaderName: "Wirdiyawan Ramadhan",
        leaderNpp: "1.3.25.06.06",
        pengertian:
          "Mengelola hubungan dan komunikasi di dalam himpunan serta lingkungan kampus Universitas Sangga Buana YPKP Bandung, baik antara anggota, pengurus, maupun alumni.",
        tugas: [
          "Merancang dan mengelola kegiatan internal untuk membangun kekompakan anggota.",
          "Memastikan komunikasi internal berjalan lancar dan efisien melalui pertemuan langsung maupun media digital.",
          "Berkolaborasi dengan pengurus lain untuk menciptakan suasana kerja yang harmonis dan suportif.",
          "Menjaga hubungan baik dengan alumni melalui kegiatan bersama.",
        ],
        tujuan: [
          "Meningkatkan solidaritas, kebersamaan, dan kerja sama antar anggota himpunan.",
          "Membangun hubungan berkesinambungan dengan alumni dan seluruh pengurus.",
          "Menjaga komunikasi internal yang efektif demi kelancaran kegiatan himpunan.",
        ],
      },
      {
        name: "Sub Bidang Eksternal",
        leaderName: "Cello Zafier Aprilio",
        leaderNpp: "1.3.25.06.19",
        pengertian:
          "Bertanggung jawab atas komunikasi dan kolaborasi dengan pihak eksternal seperti organisasi mahasiswa lain, institusi pendidikan, perusahaan, dan komunitas profesional.",
        tugas: [
          "Menjalin kerja sama eksternal melalui seminar, kompetisi, atau kolaborasi sosial.",
          "Membina hubungan dengan institusi pendidikan lain, perusahaan, dan komunitas profesional.",
          "Menjadi penghubung antara himpunan dan mitra eksternal untuk kerja sama yang bermanfaat.",
          "Menjaga reputasi himpunan di tingkat universitas, regional, maupun nasional.",
        ],
        tujuan: [
          "Memperluas jaringan organisasi eksternal untuk meningkatkan kolaborasi.",
          "Memperkuat visibilitas dan reputasi HMSI di luar kampus.",
          "Meningkatkan dukungan eksternal terhadap program kerja dan kegiatan himpunan.",
        ],
      },
    ],
    staff: [
      { name: "Abdani Permata Islam", jabatan: "Staff Bidang HUMAS", npm: "2116251030", npp: "1.3.25.06.14" },
      { name: "Mochammad Athian Fadly", jabatan: "Staff Bidang HUMAS", npm: "2116231030", npp: "1.3.24.05.21" },
      { name: "Marsa Raihhadatul Aisy Septia", jabatan: "Staff Bidang HUMAS", npm: "2116241025", npp: "1.3.24.05.18" },
      { name: "Siti Amalia Azhar", jabatan: "Staff Bidang HUMAS", npm: "2116251024", npp: "1.3.25.06.13" },
    ],
    parameterKeberhasilan:
      "Terselenggaranya sosialisasi dan kontribusi HMSI terhadap pihak luar agar HMSI semakin dikenal luas serta tercapainya komunikasi organisasi yang efektif.",
    keterangan:
      "Diharapkan partisipasi aktif dalam setiap kegiatan yang mengirimkan perwakilan resmi dengan penuh tanggung jawab.",
  },
  {
    id: "bekraf",
    code: "BID-04",
    name: "Bidang Ekonomi Kreatif",
    shortName: "BEKRAF",
    abbreviation: "BEKRAF",
    tagline:
      "Mengembangkan kemandirian finansial himpunan melalui produk, layanan kreatif, dan semangat wirausaha anggota.",
    pendahuluan:
      "Bidang Ekonomi Kreatif (BEKRAF) difokuskan untuk meningkatkan keuangan himpunan dengan memberdayakan keterampilan dan kreativitas anggota HMSI USB YPKP Bandung dalam menghasilkan produk atau layanan bernilai ekonomis.",
    kabidTitle: "Ketua Bidang Ekonomi dan Kreatif",
    kabidName: "Indra Nazru Dwi Purwanto",
    kabidNpm: "2116241026",
    kabidNpp: "1.3.24.05.01",
    kabidDescription:
      "Merumuskan, melaksanakan, dan mengawasi program pengembangan ekonomi kreatif dengan fokus menciptakan inovasi serta peluang bisnis kreatif yang memberdayakan mahasiswa Sistem Informasi.",
    kabidTugas: [
      "Menyusun dan merumuskan kebijakan serta program kerja pendukung ekonomi kreatif mahasiswa.",
      "Mengoordinasikan pelaksanaan seluruh kegiatan yang berkaitan dengan ekonomi kreatif.",
      "Memantau dan mengevaluasi efektivitas serta dampak positif program yang telah dilaksanakan.",
      "Mengawasi Sub Bidang Ekonomi dalam proses penjualan produk agar tetap transparan kepada pimpinan dan anggota HMSI.",
    ],
    icon: "briefcase",
    subBidang: [
      {
        name: "Sub Bidang Ekonomi",
        leaderName: "Anggi Natalia Rachma",
        leaderNpp: "1.3.24.05.07",
        pengertian:
          "Mengembangkan inisiatif pertumbuhan sektor ekonomi kreatif serta mengelola seluruh kegiatan usaha dan pendanaan bidang secara transparan dan akuntabel.",
        tugas: [
          "Merancang dan mengelola usaha himpunan seperti bazar, penjualan merchandise, atau sponsor.",
          "Mengelola keuangan Bidang Ekonomi Kreatif secara transparan serta menyusun laporan berkala.",
          "Mencari peluang pendanaan eksternal melalui kerja sama sponsor atau mitra usaha.",
          "Membimbing anggota mengembangkan keterampilan wirausaha dan manajemen keuangan.",
        ],
        tujuan: [
          "Meningkatkan kesejahteraan himpunan melalui pengelolaan keuangan yang baik.",
          "Menciptakan sumber pendanaan yang stabil dan berkelanjutan bagi program himpunan.",
          "Mengembangkan keterampilan wirausaha dan literasi keuangan anggota.",
        ],
      },
      {
        name: "Sub Bidang Kreatif",
        leaderName: "Rasya Saputra",
        leaderNpp: "1.3.25.06.10",
        pengertian:
          "Mengelola seluruh ide dan proyek kreatif bernilai tambah untuk menghasilkan produk, layanan, serta konsep acara yang inovatif dan bernilai ekonomis.",
        tugas: [
          "Merancang dan mengembangkan produk atau layanan kreatif seperti merchandise, desain grafis, atau konten digital.",
          "Memimpin penciptaan konsep acara atau proyek kreatif untuk meningkatkan visibilitas dan pendapatan himpunan.",
          "Mengadakan kegiatan pengembangan potensi kreatif seperti workshop atau kompetisi.",
          "Berkolaborasi dengan Sub Bidang Ekonomi dalam pemasaran dan pelaporan keuangan yang akurat.",
        ],
        tujuan: [
          "Mendorong inovasi dan kreativitas dalam menciptakan produk/layanan bernilai ekonomis.",
          "Memaksimalkan potensi kreatif anggota untuk mendukung ekonomi kreatif himpunan.",
          "Meningkatkan eksposur himpunan melalui proyek kreatif yang berdampak luas.",
        ],
      },
    ],
    staff: [
      { name: "Gina Sri Nur’aeni", jabatan: "Staff Bidang BEKRAF", npm: "2116251027", npp: "1.3.25.06.16" },
      { name: "Rega Sabrina Fatmawati", jabatan: "Staff Bidang BEKRAF", npm: "2116241027", npp: "1.3.24.05.20" },
      { name: "Gidion Ladimo", jabatan: "Staff Bidang BEKRAF", npm: "2116241019", npp: "1.3.24.05.17" },
      { name: "Yusup Suwandi", jabatan: "Staff Bidang BEKRAF", npm: "2116251003", npp: "1.3.25.06.08" },
    ],
    parameterKeberhasilan:
      "Terwujudnya pengurus HMSI USB YPKP Bandung yang kreatif, meningkatnya keuangan himpunan, serta terjalankannya wirausaha BEKRAF secara rutin.",
    keterangan:
      "Bertujuan membantu perekonomian HMSI tanpa menuntut atau memberatkan anggota secara berlebihan.",
  },
  {
    id: "medinkom",
    code: "BID-05",
    name: "Bidang Media Informasi dan Komunikasi",
    shortName: "MEDINKOM",
    abbreviation: "MEDINKOM",
    tagline:
      "Mengelola saluran informasi digital, identitas visual, dokumentasi arsip, publikasi kreatif, dan media partner HMSI.",
    pendahuluan:
      "Bidang Media Informasi dan Komunikasi (MEDINKOM) bertanggung jawab mengelola seluruh saluran informasi dan komunikasi HMSI, baik internal maupun eksternal — mulai dari publikasi, dokumentasi, arsip kegiatan, hingga strategi komunikasi kreatif untuk membangun citra positif organisasi.",
    kabidTitle: "Ketua Bidang Medinkom",
    kabidName: "Dinan Sukma Soviaurahman",
    kabidNpm: "2116251026",
    kabidNpp: "1.3.25.06.12",
    kabidDescription:
      "Pemimpin yang merencanakan, mengelola, dan mengawasi seluruh media informasi HMSI termasuk media sosial, publikasi, dokumentasi, dan arsip agar strategi komunikasi berjalan efektif.",
    kabidTugas: [
      "Mengelola media informasi dan media sosial HMSI secara konsisten dan kreatif.",
      "Membuat konten publikasi yang relevan dengan kegiatan himpunan dan isu terkini.",
      "Mengoptimalkan media digital untuk dokumentasi, publikasi, dan arsip informasi organisasi.",
      "Menyusun strategi komunikasi untuk meningkatkan engagement anggota dan publik.",
      "Berkolaborasi dengan bidang lain serta pihak eksternal untuk memperluas jangkauan informasi.",
    ],
    kabidTujuan: [
      "Menyampaikan informasi secara tepat waktu dan efektif kepada anggota dan publik.",
      "Memperkuat citra positif HMSI di media internal maupun eksternal.",
      "Meningkatkan jangkauan dan interaksi media sosial HMSI.",
    ],
    icon: "megaphone",
    subBidang: [
      {
        name: "Sub Bidang Desain",
        leaderName: "Revanza Rayandika Putra",
        leaderNpp: "1.3.25.06.17",
        pengertian:
          "Berfokus menerjemahkan ide, gagasan, dan informasi organisasi ke dalam bentuk visual yang menarik, komunikatif, dan profesional.",
        tugas: [
          "Merancang desain grafis untuk kebutuhan publikasi di media sosial.",
          "Membuat perlengkapan visual kegiatan organisasi seperti poster, banner, dan sertifikat.",
        ],
        tujuan: [
          "Menampilkan identitas visual organisasi yang konsisten, rapi, dan menarik.",
          "Mempermudah audiens memahami informasi melalui media visual.",
          "Menarik minat audiens untuk menyimak informasi lewat visual yang kreatif.",
        ],
      },
      {
        name: "Sub Bidang Informasi",
        leaderName: "Muhammad Rizqi Abdul Aziz",
        leaderNpp: "1.3.25.06.05",
        pengertian:
          "Melakukan riset dan pemantauan tren isu terkini sebagai materi konten edukatif serta mengelola proses administrasi dan komunikasi nota kesepahaman (MoU) dengan pihak luar.",
        tugas: [
          "Mencari isu atau tren terkini untuk dikembangkan menjadi materi informasi edukatif dan formal.",
          "Menyusun narasi teks (caption) untuk setiap publikasi organisasi.",
          "Mengurus administrasi dan komunikasi terkait nota kesepahaman kerja sama (MoU) dengan pihak eksternal.",
        ],
        tujuan: [
          "Memastikan konten organisasi selalu aktual dengan tetap menjaga nilai kesopanan.",
          "Membangun hubungan kolaborasi yang resmi dan strategis dengan pihak luar.",
        ],
      },
    ],
    staff: [
      { name: "Muhamad Rama Wijaya", jabatan: "Staff Bidang MEDINKOM", npm: "2116241013", npp: "1.3.24.05.06" },
      { name: "Rheiza Ahmad Nursyamsu Fauzy", jabatan: "Staff Bidang MEDINKOM", npm: "2116251017", npp: "1.3.25.06.11" },
      { name: "Razan Hafiz Muyassar", jabatan: "Staff Bidang MEDINKOM", npm: "2116251019", npp: "1.3.25.06.18" },
    ],
    parameterKeberhasilan:
      "Terlaksananya publikasi dan dokumentasi kegiatan secara rutin dan tepat waktu, meningkatnya engagement media sosial, arsip dokumentasi yang rapi, terbangunnya citra positif, serta terjalinnya kolaborasi dengan media partner.",
  },
];
