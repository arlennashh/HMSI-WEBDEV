import type {
  AttendanceEntry,
  AttendanceSession,
  AttendanceStatus,
  BidangCode,
  SafePengurus,
} from "@/lib/db";

const BIDANG_ORDER: BidangCode[] = [
  "BPH",
  "PSDM",
  "BKS",
  "HUMAS",
  "BEKRAF",
  "MEDINKOM",
  "CALON",
];

const STATUS_LIST: AttendanceStatus[] = [
  "Hadir",
  "Terlambat",
  "Izin",
  "Sakit",
  "Dispensasi",
  "Alpa",
];

function slugifyFilename(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

function formatDateTimeId(iso: string): string {
  try {
    return new Intl.DateTimeFormat("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export async function exportSessionAttendanceXlsx(params: {
  session: AttendanceSession;
  entries: AttendanceEntry[];
  pengurusList: SafePengurus[];
}) {
  const XLSX = await import("xlsx");
  const { session, entries, pengurusList } = params;

  const eligiblePengurus = pengurusList
    .filter(
      (p) =>
        p.statusAktif === "Aktif" &&
        (session.bidang === "SEMUA" || p.bidang === session.bidang)
    )
    .sort((a, b) => {
      const bDiff = BIDANG_ORDER.indexOf(a.bidang) - BIDANG_ORDER.indexOf(b.bidang);
      if (bDiff !== 0) return bDiff;
      return a.nama.localeCompare(b.nama, "id");
    });

  const entryByUserId = new Map<string, AttendanceEntry>();
  for (const ent of entries) {
    if (ent.sessionId === session.id) {
      entryByUserId.set(ent.userId, ent);
    }
  }

  // Also include any extra entry whose userId might no longer be in active list
  const extraEntries = entries.filter(
    (e) =>
      e.sessionId === session.id &&
      !eligiblePengurus.some((p) => p.id === e.userId)
  );

  const exportedAt = formatDateTimeId(new Date().toISOString());

  // --- SHEET 1: DAFTAR KEHADIRAN LENGKAP ---
  const sheet1Rows: (string | number)[][] = [
    ["REKAP ABSENSI KEGIATAN — HMSI UNIVERSITAS SANGGA BUANA YPKP BANDUNG"],
    ["Periode Kepengurusan 2026–2027"],
    [],
    ["Nama Kegiatan / Agenda", session.title, "", "Tanggal", session.date],
    ["Jenis Kegiatan", session.type, "", "Waktu", session.timeRange],
    [
      "Lingkup Bidang",
      session.bidang === "SEMUA"
        ? "Seluruh Pengurus & Calon Pengurus HMSI"
        : session.bidang === "CALON"
        ? "Calon Pengurus (Maba)"
        : `Bidang ${session.bidang}`,
      "",
      "Batas Terlambat",
      `${session.lateAfter} WIB`,
    ],
    ["Lokasi", session.location, "", "Status Sesi", session.isOpen ? "Masih Dibuka" : "Sudah Ditutup"],
    ["Diekspor Pada", exportedAt, "", "Total Target Pengurus", eligiblePengurus.length],
    [],
    [
      "No",
      "NPM",
      "NPP",
      "Nama Lengkap",
      "Bidang",
      "Jabatan",
      "Status Kehadiran",
      "Terlambat (Menit)",
      "Metode Presensi",
      "Waktu Presensi",
      "Keterangan",
    ],
  ];

  const statusCounts: Record<AttendanceStatus | "Belum Absen", number> = {
    Hadir: 0,
    Terlambat: 0,
    Izin: 0,
    Sakit: 0,
    Dispensasi: 0,
    Alpa: 0,
    "Belum Absen": 0,
  };

  let rowNum = 1;
  for (const person of eligiblePengurus) {
    const ent = entryByUserId.get(person.id);
    if (ent) {
      statusCounts[ent.status] += 1;
      sheet1Rows.push([
        rowNum++,
        ent.npm || person.npm,
        ent.npp || person.npp,
        ent.nama || person.nama,
        ent.bidang || person.bidang,
        ent.jabatan || person.jabatan,
        ent.status,
        ent.lateMinutes || 0,
        ent.method,
        formatDateTimeId(ent.checkedInAt),
        ent.note || "-",
      ]);
    } else {
      statusCounts["Belum Absen"] += 1;
      sheet1Rows.push([
        rowNum++,
        person.npm,
        person.npp,
        person.nama,
        person.bidang,
        person.jabatan,
        session.isOpen ? "Belum Absen (Tidak Hadir)" : "Alpa (Tidak Mengisi)",
        0,
        "-",
        "-",
        "Tidak mengisi absensi hingga data diekspor",
      ]);
    }
  }

  for (const ent of extraEntries) {
    statusCounts[ent.status] += 1;
    sheet1Rows.push([
      rowNum++,
      ent.npm,
      ent.npp,
      ent.nama,
      ent.bidang,
      ent.jabatan,
      ent.status,
      ent.lateMinutes || 0,
      ent.method,
      formatDateTimeId(ent.checkedInAt),
      ent.note || "-",
    ]);
  }

  const ws1 = XLSX.utils.aoa_to_sheet(sheet1Rows);
  ws1["!cols"] = [
    { wch: 5 },  // No
    { wch: 14 }, // NPM
    { wch: 15 }, // NPP
    { wch: 32 }, // Nama
    { wch: 12 }, // Bidang
    { wch: 34 }, // Jabatan
    { wch: 24 }, // Status
    { wch: 16 }, // Terlambat
    { wch: 16 }, // Metode
    { wch: 22 }, // Waktu
    { wch: 36 }, // Keterangan
  ];

  // --- SHEET 2: RINGKASAN STATUS & PER BIDANG ---
  const totalTarget = Math.max(1, eligiblePengurus.length + extraEntries.length);
  const sheet2Rows: (string | number)[][] = [
    ["RINGKASAN KEHADIRAN KEGIATAN"],
    ["Kegiatan", session.title],
    ["Tanggal", `${session.date} (${session.timeRange})`],
    [],
    ["Status Kehadiran", "Jumlah", "Persentase"],
  ];

  for (const st of STATUS_LIST) {
    const count = statusCounts[st];
    sheet2Rows.push([st, count, `${Math.round((count / totalTarget) * 100)}%`]);
  }
  sheet2Rows.push([
    "Belum Absen (Dianggap Tidak Hadir)",
    statusCounts["Belum Absen"],
    `${Math.round((statusCounts["Belum Absen"] / totalTarget) * 100)}%`,
  ]);
  sheet2Rows.push(["TOTAL PENGURUS", eligiblePengurus.length + extraEntries.length, "100%"]);

  sheet2Rows.push([]);
  sheet2Rows.push([
    "Bidang",
    "Total Pengurus",
    "Hadir",
    "Terlambat",
    "Izin/Sakit",
    "Dispensasi",
    "Alpa / Tidak Hadir",
    "% Kehadiran",
  ]);

  const bidangSet =
    session.bidang === "SEMUA" ? BIDANG_ORDER : [session.bidang];

  for (const b of bidangSet) {
    const members = eligiblePengurus.filter((p) => p.bidang === b);
    if (members.length === 0) continue;
    let bHadir = 0;
    let bTelat = 0;
    let bIzinSakit = 0;
    let bDisp = 0;
    let bAlpa = 0;

    for (const m of members) {
      const ent = entryByUserId.get(m.id);
      if (!ent) {
        bAlpa += 1;
      } else if (ent.status === "Hadir") {
        bHadir += 1;
      } else if (ent.status === "Terlambat") {
        bTelat += 1;
      } else if (ent.status === "Izin" || ent.status === "Sakit") {
        bIzinSakit += 1;
      } else if (ent.status === "Dispensasi") {
        bDisp += 1;
      } else {
        bAlpa += 1;
      }
    }

    const bPct = Math.round(((bHadir + bTelat + bDisp) / members.length) * 100);
    sheet2Rows.push([
      b,
      members.length,
      bHadir,
      bTelat,
      bIzinSakit,
      bDisp,
      bAlpa,
      `${bPct}%`,
    ]);
  }

  const ws2 = XLSX.utils.aoa_to_sheet(sheet2Rows);
  ws2["!cols"] = [
    { wch: 34 },
    { wch: 15 },
    { wch: 12 },
    { wch: 12 },
    { wch: 12 },
    { wch: 12 },
    { wch: 18 },
    { wch: 14 },
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws1, "Daftar Kehadiran");
  XLSX.utils.book_append_sheet(wb, ws2, "Ringkasan");

  const slug = slugifyFilename(session.title) || session.tokenCode.toLowerCase();
  const filename = `Absensi-HMSI-${session.date}-${slug}.xlsx`;
  XLSX.writeFile(wb, filename);
}

export interface PeriodRecapRow {
  person: SafePengurus;
  totalSessions: number;
  hadir: number;
  terlambat: number;
  izin: number;
  sakit: number;
  dispensasi: number;
  alpa: number;
  persentase: number;
}

export async function exportPeriodRecapXlsx(params: {
  rows: PeriodRecapRow[];
  totalSessions: number;
}) {
  const XLSX = await import("xlsx");
  const { rows, totalSessions } = params;

  const sheetRows: (string | number)[][] = [
    ["REKAP KEAKTIFAN PENGURUS — HMSI UNIVERSITAS SANGGA BUANA YPKP BANDUNG"],
    ["Periode Kepengurusan 2026–2027"],
    ["Total Sesi Absensi Tercatat", totalSessions, "", "Diekspor Pada", formatDateTimeId(new Date().toISOString())],
    [],
    [
      "No",
      "NPM",
      "NPP",
      "Nama Lengkap",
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
  ];

  rows.forEach((r, idx) => {
    sheetRows.push([
      idx + 1,
      r.person.npm,
      r.person.npp,
      r.person.nama,
      r.person.bidang,
      r.person.jabatan,
      r.totalSessions,
      r.hadir,
      r.terlambat,
      r.izin,
      r.sakit,
      r.dispensasi,
      r.alpa,
      `${r.persentase}%`,
    ]);
  });

  const ws = XLSX.utils.aoa_to_sheet(sheetRows);
  ws["!cols"] = [
    { wch: 5 },
    { wch: 14 },
    { wch: 15 },
    { wch: 32 },
    { wch: 12 },
    { wch: 34 },
    { wch: 11 },
    { wch: 9 },
    { wch: 11 },
    { wch: 8 },
    { wch: 8 },
    { wch: 12 },
    { wch: 8 },
    { wch: 14 },
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Rekap Keaktifan");

  const today = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, `Rekap-Keaktifan-HMSI-${today}.xlsx`);
}

export async function exportProgramRegistrationsXlsx(params: {
  title: string;
  registrations: {
    programTitle: string;
    bidang: string;
    name: string;
    npm: string;
    email: string;
    phone: string;
    note: string;
    createdAt: string;
  }[];
}) {
  const XLSX = await import("xlsx");
  const { title, registrations } = params;

  const rows: (string | number)[][] = [
    ["DAFTAR PENDAFTAR PROGRAM KERJA — HMSI USB YPKP BANDUNG"],
    ["Filter Kegiatan", title, "", "Total Pendaftar", registrations.length],
    ["Diekspor Pada", formatDateTimeId(new Date().toISOString())],
    [],
    [
      "No",
      "Program Kerja",
      "Bidang",
      "Nama Lengkap",
      "NPM / Instansi",
      "Email",
      "No. WhatsApp",
      "Catatan",
      "Waktu Daftar",
    ],
  ];

  registrations.forEach((r, idx) => {
    rows.push([
      idx + 1,
      r.programTitle,
      r.bidang,
      r.name,
      r.npm || "-",
      r.email,
      r.phone || "-",
      r.note || "-",
      formatDateTimeId(r.createdAt),
    ]);
  });

  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws["!cols"] = [
    { wch: 5 },
    { wch: 32 },
    { wch: 12 },
    { wch: 28 },
    { wch: 18 },
    { wch: 28 },
    { wch: 16 },
    { wch: 28 },
    { wch: 20 },
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Pendaftar Proker");
  const slug = slugifyFilename(title) || "semua";
  XLSX.writeFile(wb, `Pendaftar-Proker-HMSI-${slug}.xlsx`);
}

export async function exportFinanceXlsx(params: {
  month: string;
  financeLogs: {
    date: string;
    type: string;
    category: string;
    title: string;
    amount: number;
    note: string;
    recordedBy: string;
  }[];
  kasRows: {
    nama: string;
    bidang: string;
    npp: string;
    status: string;
    amount: number;
    paidAt: string;
  }[];
}) {
  const XLSX = await import("xlsx");
  const { month, financeLogs, kasRows } = params;

  const totalIn = financeLogs
    .filter((f) => f.type === "Pemasukan")
    .reduce((acc, f) => acc + f.amount, 0);
  const totalOut = financeLogs
    .filter((f) => f.type === "Pengeluaran")
    .reduce((acc, f) => acc + f.amount, 0);

  const s1: (string | number)[][] = [
    ["LAPORAN ARUS KAS & KEUANGAN — HMSI USB YPKP BANDUNG"],
    ["Total Pemasukan", totalIn, "Total Pengeluaran", totalOut, "Saldo Akhir", totalIn - totalOut],
    ["Diekspor Pada", formatDateTimeId(new Date().toISOString())],
    [],
    ["No", "Tanggal", "Jenis", "Kategori", "Keterangan", "Nominal (Rp)", "Catatan", "Dicatat Oleh"],
  ];

  financeLogs.forEach((f, idx) => {
    s1.push([
      idx + 1,
      f.date,
      f.type,
      f.category,
      f.title,
      f.amount,
      f.note || "-",
      f.recordedBy,
    ]);
  });

  const ws1 = XLSX.utils.aoa_to_sheet(s1);
  ws1["!cols"] = [
    { wch: 5 },
    { wch: 14 },
    { wch: 14 },
    { wch: 18 },
    { wch: 32 },
    { wch: 16 },
    { wch: 28 },
    { wch: 22 },
  ];

  const lunasCount = kasRows.filter((k) => k.status === "Lunas").length;
  const s2: (string | number)[][] = [
    [`REKAP IURAN KAS PENGURUS BULAN ${month} — HMSI USB YPKP BANDUNG`],
    ["Sudah Lunas", lunasCount, "Belum Lunas", kasRows.length - lunasCount],
    [],
    ["No", "Nama Pengurus", "Bidang", "NPP", "Status Kas", "Nominal (Rp)", "Tanggal Lunas"],
  ];

  kasRows.forEach((k, idx) => {
    s2.push([idx + 1, k.nama, k.bidang, k.npp, k.status, k.amount, k.paidAt || "-"]);
  });

  const ws2 = XLSX.utils.aoa_to_sheet(s2);
  ws2["!cols"] = [
    { wch: 5 },
    { wch: 32 },
    { wch: 12 },
    { wch: 16 },
    { wch: 14 },
    { wch: 15 },
    { wch: 20 },
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws1, "Arus Kas");
  XLSX.utils.book_append_sheet(wb, ws2, `Kas ${month}`);
  XLSX.writeFile(wb, `Keuangan-Kas-HMSI-${month}.xlsx`);
}
