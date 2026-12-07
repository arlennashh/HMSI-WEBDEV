"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Award,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  FileSpreadsheet,
  FolderArchive,
  Plus,
  ShoppingBag,
  Trash2,
  Upload,
  Wallet,
  Loader2,
  Search,
  Lock,
} from "lucide-react";
import type { BidangCode, SafePengurus } from "@/lib/db";
import { canEditKas, canEditMerch } from "@/lib/permissions";
import type {
  AgendaEvent,
  ArchiveDocument,
  CertRole,
  CertificateRecord,
  DocumentCategory,
  FinanceRecord,
  FinanceType,
  KasPayment,
  MerchCategory,
  MerchItem,
  MerchStatus,
  ProgramRegistration,
} from "@/data/extras";
import { LiquidSegmentedControl } from "@/components/LiquidSegmentedControl";
import { AgendaCalendar } from "@/components/AgendaCalendar";
import { useMacDialog } from "@/components/MacDialogProvider";
import {
  exportFinanceXlsx,
  exportProgramRegistrationsXlsx,
} from "@/lib/exportExcel";

interface PortalOrgPanelProps {
  currentUser: SafePengurus;
  pengurusList: SafePengurus[];
  initialRegistrations: ProgramRegistration[];
  initialFinanceLogs: FinanceRecord[];
  initialKasPayments: KasPayment[];
  initialDocuments: ArchiveDocument[];
  initialAgendas: AgendaEvent[];
  initialMerch: MerchItem[];
  initialCertificates: CertificateRecord[];
  onNotice: (type: "ok" | "err", text: string) => void;
}

type OrgSubTab =
  | "pendaftar"
  | "keuangan"
  | "dokumen"
  | "kalender"
  | "sertifikat"
  | "merch";

const SUB_TABS: readonly { value: OrgSubTab; label: string }[] = [
  { value: "pendaftar", label: "Pendaftar Proker" },
  { value: "keuangan", label: "Kas & Keuangan" },
  { value: "dokumen", label: "Arsip & Notulensi" },
  { value: "kalender", label: "Kalender Agenda" },
  { value: "sertifikat", label: "Sertifikat" },
  { value: "merch", label: "Merch BEKRAF" },
];

const DOC_CATEGORIES: readonly ("SEMUA" | DocumentCategory)[] = [
  "SEMUA",
  "Notulensi Rapat",
  "SK & Legalitas",
  "Template Surat",
  "Proposal & LPJ",
  "GBHPK & AD/ART",
];

function formatRp(val: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(val);
}

export function PortalOrgPanel({
  currentUser,
  pengurusList,
  initialRegistrations = [],
  initialFinanceLogs = [],
  initialKasPayments = [],
  initialDocuments = [],
  initialAgendas = [],
  initialMerch = [],
  initialCertificates = [],
  onNotice,
}: PortalOrgPanelProps) {
  const { confirmAction } = useMacDialog();
  const isAdminOrAbove =
    currentUser.role === "superadmin" || currentUser.role === "admin";
  const canManageKas = canEditKas(currentUser);
  const canManageMerch = canEditMerch(currentUser);

  const [subTab, setSubTab] = useState<OrgSubTab>("pendaftar");
  const [busy, setBusy] = useState(false);

  // 1. Program Registrations
  const [registrations, setRegistrations] = useState<ProgramRegistration[]>(
    () => (Array.isArray(initialRegistrations) ? initialRegistrations : [])
  );
  const [regFilter, setRegFilter] = useState("SEMUA");

  const regProgramOptions = useMemo(() => {
    const titles = Array.from(new Set(registrations.map((r) => r.programTitle)));
    return ["SEMUA", ...titles];
  }, [registrations]);

  const filteredRegs = useMemo(() => {
    if (regFilter === "SEMUA") return registrations;
    return registrations.filter((r) => r.programTitle === regFilter);
  }, [registrations, regFilter]);

  const handleDeleteReg = async (reg: ProgramRegistration) => {
    const ok = await confirmAction({
      title: "Hapus Data Pendaftar?",
      message: `Hapus pendaftaran "${reg.name}" pada "${reg.programTitle}"?`,
      confirmLabel: "Hapus",
      tone: "danger",
    });
    if (!ok) return;
    const res = await fetch(`/api/proker/register?id=${encodeURIComponent(reg.id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setRegistrations((prev) => prev.filter((r) => r.id !== reg.id));
      onNotice("ok", "Data pendaftar dihapus.");
    }
  };

  // 2. Finance & Monthly Kas
  const [financeLogs, setFinanceLogs] = useState<FinanceRecord[]>(() =>
    Array.isArray(initialFinanceLogs) ? initialFinanceLogs : []
  );
  const [kasPayments, setKasPayments] = useState<KasPayment[]>(() =>
    Array.isArray(initialKasPayments) ? initialKasPayments : []
  );
  const [kasMonth, setKasMonth] = useState("");
  const [kasNominal, setKasNominal] = useState(10000);
  const [fDate, setFDate] = useState("");
  const [fType, setFType] = useState<FinanceType>("Pemasukan");
  const [fCategory, setFCategory] = useState("Uang Kas");
  const [fTitle, setFTitle] = useState("");
  const [fAmount, setFAmount] = useState("");
  const [fNote, setFNote] = useState("");

  const financeSummary = useMemo(() => {
    const totalIn = financeLogs
      .filter((f) => f.type === "Pemasukan")
      .reduce((acc, f) => acc + f.amount, 0);
    const totalOut = financeLogs
      .filter((f) => f.type === "Pengeluaran")
      .reduce((acc, f) => acc + f.amount, 0);
    return { totalIn, totalOut, balance: totalIn - totalOut };
  }, [financeLogs]);

  const handleAddFinance = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/keuangan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date: fDate,
          type: fType,
          category: fCategory,
          title: fTitle,
          amount: Number(fAmount),
          note: fNote,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setFinanceLogs((prev) => [json.record as FinanceRecord, ...prev]);
      setFTitle("");
      setFAmount("");
      setFNote("");
      onNotice("ok", `Transaksi ${fType} berhasil dicatat.`);
    } catch (err) {
      onNotice("err", err instanceof Error ? err.message : "Gagal mencatat keuangan.");
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteFinance = async (id: string) => {
    const ok = await confirmAction({
      title: "Hapus Catatan Transaksi?",
      message: "Catatan pemasukan/pengeluaran ini akan dihapus dari rekap keuangan.",
      confirmLabel: "Hapus",
      tone: "danger",
    });
    if (!ok) return;
    const res = await fetch(`/api/keuangan?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setFinanceLogs((prev) => prev.filter((f) => f.id !== id));
      onNotice("ok", "Catatan transaksi dihapus.");
    }
  };

  const handleToggleKas = async (person: SafePengurus, nextStatus: "Lunas" | "Belum") => {
    try {
      const res = await fetch("/api/keuangan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "set_kas",
          userId: person.id,
          month: kasMonth,
          amount: kasNominal,
          status: nextStatus,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      const saved = json.kasPayment as KasPayment;
      setKasPayments((prev) => [
        saved,
        ...prev.filter((k) => !(k.userId === saved.userId && k.month === saved.month)),
      ]);
      onNotice("ok", `Kas ${person.nama} (${kasMonth}) ditandai ${nextStatus}.`);
    } catch (err) {
      onNotice("err", err instanceof Error ? err.message : "Gagal memperbarui status kas.");
    }
  };

  // 3. Documents & Notulensi
  const [documents, setDocuments] = useState<ArchiveDocument[]>(() =>
    Array.isArray(initialDocuments) ? initialDocuments : []
  );
  const [docCategoryFilter, setDocCategoryFilter] = useState<
    "SEMUA" | DocumentCategory
  >("SEMUA");
  const [docSearch, setDocSearch] = useState("");
  const [docMonthFilter, setDocMonthFilter] = useState("");
  const [docSortBy, setDocSortBy] = useState<
    "date_desc" | "date_asc" | "title_asc" | "category_asc"
  >("date_desc");
  const [dTitle, setDTitle] = useState("");
  const [dCategory, setDCategory] = useState<DocumentCategory>("Notulensi Rapat");
  const [dDate, setDDate] = useState("");
  const [dUrl, setDUrl] = useState("");
  const [dSummary, setDSummary] = useState("");

  const filteredDocuments = useMemo(() => {
    const q = docSearch.trim().toLowerCase();
    const list = documents.filter((doc) => {
      if (docCategoryFilter !== "SEMUA" && doc.category !== docCategoryFilter) {
        return false;
      }
      if (docMonthFilter && !String(doc.date || "").startsWith(docMonthFilter)) {
        return false;
      }
      if (q) {
        const hay = `${doc.title} ${doc.summary} ${doc.category} ${doc.uploadedBy} ${doc.date}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (docSortBy === "date_asc") {
        return String(a.date || "").localeCompare(String(b.date || ""));
      }
      if (docSortBy === "title_asc") {
        return a.title.localeCompare(b.title, "id");
      }
      if (docSortBy === "category_asc") {
        const c = a.category.localeCompare(b.category, "id");
        if (c !== 0) return c;
        return String(b.date || "").localeCompare(String(a.date || ""));
      }
      // default: date_desc
      return String(b.date || "").localeCompare(String(a.date || ""));
    });
  }, [documents, docCategoryFilter, docSearch, docMonthFilter, docSortBy]);

  const handleAddDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/dokumen", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: dTitle,
          category: dCategory,
          date: dDate,
          url: dUrl,
          summary: dSummary,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setDocuments((prev) => [json.document as ArchiveDocument, ...prev]);
      setDTitle("");
      setDUrl("");
      setDSummary("");
      onNotice("ok", "Dokumen / notulensi berhasil ditambahkan ke arsip.");
    } catch (err) {
      onNotice("err", err instanceof Error ? err.message : "Gagal menyimpan dokumen.");
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteDoc = async (doc: ArchiveDocument) => {
    const ok = await confirmAction({
      title: "Hapus Dokumen Arsip?",
      message: `Hapus "${doc.title}" dari arsip pengurus?`,
      confirmLabel: "Hapus",
      tone: "danger",
    });
    if (!ok) return;
    const res = await fetch(`/api/dokumen?id=${encodeURIComponent(doc.id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setDocuments((prev) => prev.filter((d) => d.id !== doc.id));
      onNotice("ok", "Dokumen arsip dihapus.");
    }
  };

  // 4. Agenda Calendar
  const [agendas, setAgendas] = useState<AgendaEvent[]>(() =>
    Array.isArray(initialAgendas) ? initialAgendas : []
  );
  const [agTitle, setAgTitle] = useState("");
  const [agDate, setAgDate] = useState("");

  useEffect(() => {
    const today = new Date().toISOString().slice(0, 10);
    const month = today.slice(0, 7);
    setKasMonth((prev) => prev || month);
    setFDate((prev) => prev || today);
    setDDate((prev) => prev || today);
    setAgDate((prev) => prev || today);
  }, []);
  const [agStart, setAgStart] = useState("09:00");
  const [agEnd, setAgEnd] = useState("12:00");
  const [agLoc, setAgLoc] = useState("Student Center Lt. 3 USB YPKP Bandung");
  const [agBidang, setAgBidang] = useState<BidangCode | "SEMUA">("SEMUA");
  const [agType, setAgType] = useState<AgendaEvent["type"]>("Agenda");
  const [agDesc, setAgDesc] = useState("");

  const handleAddAgenda = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/agenda", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: agTitle,
          date: agDate,
          startTime: agStart,
          endTime: agEnd,
          location: agLoc,
          bidang: agBidang,
          type: agType,
          description: agDesc,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setAgendas((prev) =>
        [...prev, json.agenda as AgendaEvent].sort((a, b) =>
          a.date.localeCompare(b.date)
        )
      );
      setAgTitle("");
      setAgDesc("");
      onNotice("ok", "Agenda berhasil ditambahkan ke Kalender HMSI.");
    } catch (err) {
      onNotice("err", err instanceof Error ? err.message : "Gagal menambah agenda.");
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteAgenda = async (ag: AgendaEvent) => {
    const ok = await confirmAction({
      title: "Hapus Agenda dari Kalender?",
      message: `Hapus jadwal "${ag.title}" (${ag.date})?`,
      confirmLabel: "Hapus",
      tone: "danger",
    });
    if (!ok) return;
    const res = await fetch(`/api/agenda?id=${encodeURIComponent(ag.id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setAgendas((prev) => prev.filter((a) => a.id !== ag.id));
      onNotice("ok", "Agenda dihapus dari kalender.");
    }
  };

  // 5. Certificates
  const [certs, setCerts] = useState<CertificateRecord[]>(() =>
    Array.isArray(initialCertificates) ? initialCertificates : []
  );
  const [cNumber, setCNumber] = useState("HMSI/CERT/2026/003");
  const [cName, setCName] = useState("");
  const [cNpm, setCNpm] = useState("");
  const [cEvent, setCEvent] = useState("");
  const [cRole, setCRole] = useState<CertRole>("Peserta");
  const [cBidang, setCBidang] = useState("PSDM");

  const handleAddCert = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/sertifikat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          certNumber: cNumber,
          recipientName: cName,
          npm: cNpm,
          eventName: cEvent,
          role: cRole,
          bidang: cBidang,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setCerts((prev) => [json.certificate as CertificateRecord, ...prev]);
      setCName("");
      setCNpm("");
      setCNumber(`HMSI/CERT/2026/${String(certs.length + 2).padStart(3, "0")}`);
      onNotice("ok", `Sertifikat ${json.certificate.certNumber} berhasil diterbitkan!`);
    } catch (err) {
      onNotice("err", err instanceof Error ? err.message : "Gagal menerbitkan sertifikat.");
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteCert = async (cert: CertificateRecord) => {
    const ok = await confirmAction({
      title: "Hapus Data Sertifikat?",
      message: `Hapus sertifikat ${cert.certNumber} milik ${cert.recipientName}?`,
      confirmLabel: "Hapus",
      tone: "danger",
    });
    if (!ok) return;
    const res = await fetch(`/api/sertifikat?id=${encodeURIComponent(cert.id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setCerts((prev) => prev.filter((c) => c.id !== cert.id));
      onNotice("ok", "Sertifikat dihapus.");
    }
  };

  // 6. Merch BEKRAF
  const [merchList, setMerchList] = useState<MerchItem[]>(() =>
    Array.isArray(initialMerch) ? initialMerch : []
  );
  const [mName, setMName] = useState("");
  const [mCat, setMCat] = useState<MerchCategory>("PDH & Kemeja");
  const [mPrice, setMPrice] = useState("150000");
  const [mStatus, setMStatus] = useState<MerchStatus>("Pre-Order Dibuka");
  const [mSizes, setMSizes] = useState("S, M, L, XL, XXL");
  const [mImage, setMImage] = useState("/images/hero-hmsi.jpg");
  const [mDesc, setMDesc] = useState("");
  const [uploadingMerch, setUploadingMerch] = useState(false);

  const handleUploadMerchImg = async (file: File) => {
    setUploadingMerch(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", "galeri");
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setMImage(json.url);
      onNotice("ok", "Foto produk berhasil diunggah!");
    } catch (err) {
      onNotice("err", err instanceof Error ? err.message : "Gagal unggah foto.");
    } finally {
      setUploadingMerch(false);
    }
  };

  const handleAddMerch = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/cms/merch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: mName,
          category: mCat,
          price: Number(mPrice),
          status: mStatus,
          sizes: mSizes,
          image: mImage,
          description: mDesc,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setMerchList((prev) => [json.item as MerchItem, ...prev]);
      setMName("");
      setMDesc("");
      onNotice("ok", "Produk Merchandise BEKRAF berhasil ditambahkan!");
    } catch (err) {
      onNotice("err", err instanceof Error ? err.message : "Gagal menambah produk.");
    } finally {
      setBusy(false);
    }
  };

  const handleToggleMerchStatus = async (item: MerchItem) => {
    const nextStatus: MerchStatus =
      item.status === "Pre-Order Dibuka"
        ? "Ready Stock"
        : item.status === "Ready Stock"
        ? "PO Ditutup"
        : "Pre-Order Dibuka";
    const res = await fetch("/api/cms/merch", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...item, status: nextStatus }),
    });
    const json = await res.json();
    if (res.ok) {
      setMerchList((prev) =>
        prev.map((m) => (m.id === item.id ? (json.item as MerchItem) : m))
      );
      onNotice("ok", `Status "${item.name}" diubah menjadi ${nextStatus}.`);
    }
  };

  const handleDeleteMerch = async (item: MerchItem) => {
    const ok = await confirmAction({
      title: "Hapus Produk Merchandise?",
      message: `Hapus "${item.name}" dari etalase BEKRAF?`,
      confirmLabel: "Hapus",
      tone: "danger",
    });
    if (!ok) return;
    const res = await fetch(`/api/cms/merch?id=${encodeURIComponent(item.id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setMerchList((prev) => prev.filter((m) => m.id !== item.id));
      onNotice("ok", "Produk merchandise dihapus.");
    }
  };

  return (
    <div className="space-y-6">
      <LiquidSegmentedControl
        options={SUB_TABS}
        value={subTab}
        onChange={setSubTab}
        ariaLabel="Menu Operasional Organisasi"
      />

      {/* 1. PENDAFTAR PROKER */}
      {subTab === "pendaftar" && (
        <div className="tab-panel-enter space-y-4">
          <div className="liquid-glass-subtle flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
            <div className="flex items-center gap-2.5">
              <ClipboardList className="h-5 w-5 text-violet-700" />
              <div>
                <p className="text-sm font-bold text-slate-900">
                  Pendaftar Program Kerja & Event ({filteredRegs.length})
                </p>
                <p className="text-xs text-slate-600">
                  Data otomatis masuk dari formulir registrasi di halaman publik /proker.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={regFilter}
                onChange={(e) => setRegFilter(e.target.value)}
                className="macos-input rounded-full px-3.5 py-2 text-xs font-semibold"
              >
                {regProgramOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt === "SEMUA" ? "Semua Program Kerja" : opt}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={async () => {
                  await exportProgramRegistrationsXlsx({
                    title: regFilter,
                    registrations: filteredRegs,
                  });
                  onNotice("ok", "File Excel (.xlsx) daftar pendaftar berhasil diunduh.");
                }}
                className="liquid-glass inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold text-emerald-700"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" />
                Excel (.xlsx)
              </button>
            </div>
          </div>

          {filteredRegs.length === 0 ? (
            <div className="liquid-glass rounded-3xl p-10 text-center text-xs text-slate-500">
              Belum ada pendaftar yang masuk untuk filter ini.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-white/80 bg-white/60">
              <table className="min-w-full divide-y divide-violet-100 text-left text-xs">
                <thead className="bg-violet-50/70 font-mono text-[11px] uppercase tracking-wider text-violet-900">
                  <tr>
                    <th className="px-4 py-3">Peserta</th>
                    <th className="px-4 py-3">Program Kerja</th>
                    <th className="px-4 py-3">Kontak</th>
                    <th className="px-4 py-3">Waktu Daftar</th>
                    {isAdminOrAbove && <th className="px-4 py-3 text-right">Aksi</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-violet-100/70">
                  {filteredRegs.map((r) => (
                    <tr key={r.id}>
                      <td className="px-4 py-3">
                        <p className="font-bold text-slate-900">{r.name}</p>
                        <p className="font-mono text-[11px] text-slate-500">
                          NPM/Instansi: {r.npm}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <span className="rounded-full bg-violet-600/12 px-2 py-0.5 font-mono text-[10px] font-semibold text-violet-800">
                          {r.bidang}
                        </span>
                        <p className="mt-1 font-medium text-slate-800">{r.programTitle}</p>
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        <p>{r.email}</p>
                        <p className="font-mono text-[11px] text-slate-500">{r.phone}</p>
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] text-slate-500">
                        {new Date(r.createdAt).toLocaleDateString("id-ID")}
                      </td>
                      {isAdminOrAbove && (
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleDeleteReg(r)}
                            className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                            title="Hapus pendaftar"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* 2. KAS & KEUANGAN */}
      {subTab === "keuangan" && (
        <div className="tab-panel-enter space-y-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="liquid-glass rounded-2xl p-4">
              <p className="font-mono text-[10px] uppercase text-emerald-700 font-bold">
                Total Pemasukan
              </p>
              <p className="mt-1 font-mono text-xl font-extrabold text-emerald-700">
                {formatRp(financeSummary.totalIn)}
              </p>
            </div>
            <div className="liquid-glass rounded-2xl p-4">
              <p className="font-mono text-[10px] uppercase text-rose-700 font-bold">
                Total Pengeluaran
              </p>
              <p className="mt-1 font-mono text-xl font-extrabold text-rose-600">
                {formatRp(financeSummary.totalOut)}
              </p>
            </div>
            <div className="liquid-glass-tinted rounded-2xl p-4 flex items-center justify-between gap-2">
              <div>
                <p className="font-mono text-[10px] uppercase text-violet-800 font-bold">
                  Saldo Akhir Kas
                </p>
                <p className="mt-1 font-mono text-xl font-extrabold text-slate-900">
                  {formatRp(financeSummary.balance)}
                </p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  const kasRows = pengurusList
                    .filter((p) => p.role !== "calon_pengurus")
                    .map((p) => {
                    const rec = kasPayments.find(
                      (k) => k.userId === p.id && k.month === kasMonth
                    );
                    return {
                      nama: p.nama,
                      bidang: p.bidang,
                      npp: p.npp,
                      status: rec?.status || "Belum",
                      amount: rec?.amount || kasNominal,
                      paidAt: rec?.paidAt || "-",
                    };
                  });
                  await exportFinanceXlsx({
                    month: kasMonth,
                    financeLogs,
                    kasRows,
                  });
                  onNotice("ok", `File Excel (.xlsx) Keuangan & Kas ${kasMonth} diunduh.`);
                }}
                className="btn-purple-glass inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold shrink-0"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" />
                Excel
              </button>
            </div>
          </div>

          {!canManageKas && (
            <div className="liquid-glass-subtle flex items-center gap-2.5 rounded-2xl border border-amber-200/70 bg-amber-50/55 px-4 py-3 text-xs text-amber-950">
              <Lock className="h-4 w-4 shrink-0 text-amber-700" />
              <span>
                <strong>Mode Lihat Saja:</strong> Pencatatan & pengeditan kas bulanan maupun arus kas hanya dapat dilakukan oleh{" "}
                <strong>Ariena Amarantha (Bendahara Umum)</strong>.
              </span>
            </div>
          )}

          {canManageKas && (
            <form
              onSubmit={handleAddFinance}
              className="liquid-glass rounded-3xl p-5 space-y-3"
            >
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                <Wallet className="h-4 w-4 text-violet-700" />
                Catat Pemasukan / Pengeluaran Kas
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
                <input
                  type="date"
                  value={fDate}
                  onChange={(e) => setFDate(e.target.value)}
                  className="macos-input rounded-xl px-3 py-2 text-xs"
                />
                <select
                  value={fType}
                  onChange={(e) => setFType(e.target.value as FinanceType)}
                  className="macos-input rounded-xl px-3 py-2 text-xs font-semibold"
                >
                  <option value="Pemasukan">Pemasukan</option>
                  <option value="Pengeluaran">Pengeluaran</option>
                </select>
                <input
                  type="text"
                  value={fCategory}
                  onChange={(e) => setFCategory(e.target.value)}
                  placeholder="Kategori (Kas / Proker / Sponsor)"
                  className="macos-input rounded-xl px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  required
                  value={fTitle}
                  onChange={(e) => setFTitle(e.target.value)}
                  placeholder="Keterangan transaksi"
                  className="macos-input rounded-xl px-3 py-2 text-xs lg:col-span-2"
                />
                <input
                  type="number"
                  required
                  min={1}
                  value={fAmount}
                  onChange={(e) => setFAmount(e.target.value)}
                  placeholder="Nominal (Rp)"
                  className="macos-input rounded-xl px-3 py-2 font-mono text-xs"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <input
                  type="text"
                  value={fNote}
                  onChange={(e) => setFNote(e.target.value)}
                  placeholder="Catatan tambahan / no. kwitansi (opsional)"
                  className="macos-input flex-1 min-w-[200px] rounded-xl px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="btn-purple-glass inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-semibold"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Simpan Transaksi
                </button>
              </div>
            </form>
          )}

          {/* Monthly Kas Checklist (38 Pengurus) */}
          <div className="liquid-glass rounded-3xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Status Iuran Kas Bulanan Pengurus ({pengurusList.length} Orang)
                </h3>
                <p className="text-xs text-slate-500">
                  {canManageKas
                    ? "Klik tombol Lunas / Belum pada tiap pengurus untuk memperbarui status kas."
                    : "Transparansi pembayaran iuran kas bulanan pengurus HMSI (hanya dapat diubah oleh Bendahara Umum)."}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="month"
                  value={kasMonth}
                  onChange={(e) => setKasMonth(e.target.value)}
                  className="macos-input rounded-full px-3 py-1.5 font-mono text-xs font-semibold"
                />
                {canManageKas && (
                  <input
                    type="number"
                    value={kasNominal}
                    onChange={(e) => setKasNominal(Number(e.target.value) || 10000)}
                    title="Nominal kas per bulan"
                    className="macos-input w-28 rounded-full px-3 py-1.5 font-mono text-xs"
                  />
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 max-h-80 overflow-y-auto pr-1">
              {pengurusList
                .filter((p) => p.role !== "calon_pengurus")
                .map((p) => {
                const rec = kasPayments.find(
                  (k) => k.userId === p.id && k.month === kasMonth
                );
                const isPaid = rec?.status === "Lunas";
                return (
                  <div
                    key={p.id}
                    className="liquid-glass-subtle flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-bold text-slate-900">{p.nama}</p>
                      <p className="font-mono text-[10px] text-slate-500">
                        {p.bidang} · {isPaid ? `Lunas (${rec?.paidAt})` : "Belum lunas"}
                      </p>
                    </div>
                    {canManageKas ? (
                      <button
                        type="button"
                        onClick={() =>
                          handleToggleKas(p, isPaid ? "Belum" : "Lunas")
                        }
                        className={`shrink-0 rounded-full px-2.5 py-1 font-mono text-[10px] font-bold transition-colors ${
                          isPaid
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-rose-100 text-rose-700 hover:bg-emerald-100 hover:text-emerald-800"
                        }`}
                      >
                        {isPaid ? "Lunas ✓" : "Belum"}
                      </button>
                    ) : (
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold ${
                          isPaid
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-rose-100 text-rose-700"
                        }`}
                      >
                        {isPaid ? "Lunas" : "Belum"}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Finance History List */}
          {financeLogs.length > 0 && (
            <div className="overflow-x-auto rounded-2xl border border-white/80 bg-white/60">
              <table className="min-w-full divide-y divide-violet-100 text-left text-xs">
                <thead className="bg-violet-50/70 font-mono text-[11px] uppercase text-violet-900">
                  <tr>
                    <th className="px-4 py-3">Tanggal</th>
                    <th className="px-4 py-3">Keterangan</th>
                    <th className="px-4 py-3">Jenis</th>
                    <th className="px-4 py-3 text-right">Nominal</th>
                    {canManageKas && <th className="px-4 py-3 text-right">Aksi</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-violet-100/70">
                  {financeLogs.map((f) => (
                    <tr key={f.id}>
                      <td className="px-4 py-3 font-mono text-slate-600">{f.date}</td>
                      <td className="px-4 py-3">
                        <p className="font-bold text-slate-900">{f.title}</p>
                        <p className="text-[11px] text-slate-500">
                          {f.category} {f.note ? `· ${f.note}` : ""} · oleh {f.recordedBy}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold ${
                            f.type === "Pemasukan"
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-rose-100 text-rose-700"
                          }`}
                        >
                          {f.type}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-bold text-slate-900">
                        {f.type === "Pemasukan" ? "+" : "-"} {formatRp(f.amount)}
                      </td>
                      {canManageKas && (
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleDeleteFinance(f.id)}
                            className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* 3. ARSIP DOKUMEN & NOTULENSI */}
      {subTab === "dokumen" && (
        <div className="tab-panel-enter space-y-5">
          {isAdminOrAbove && (
            <form
              onSubmit={handleAddDoc}
              className="liquid-glass rounded-3xl p-5 space-y-3"
            >
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                <FolderArchive className="h-4 w-4 text-violet-700" />
                Tambah Arsip Dokumen / Notulensi Rapat
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <input
                  type="text"
                  required
                  value={dTitle}
                  onChange={(e) => setDTitle(e.target.value)}
                  placeholder="Judul Notulensi / Dokumen"
                  className="macos-input rounded-xl px-3.5 py-2.5 text-xs sm:col-span-2"
                />
                <select
                  value={dCategory}
                  onChange={(e) => setDCategory(e.target.value as DocumentCategory)}
                  className="macos-input rounded-xl px-3.5 py-2.5 text-xs font-semibold"
                >
                  <option value="Notulensi Rapat">Notulensi Rapat</option>
                  <option value="SK & Legalitas">SK & Legalitas</option>
                  <option value="Template Surat">Template Surat</option>
                  <option value="Proposal & LPJ">Proposal & LPJ</option>
                  <option value="GBHPK & AD/ART">GBHPK & AD/ART</option>
                </select>
                <input
                  type="date"
                  value={dDate}
                  onChange={(e) => setDDate(e.target.value)}
                  className="macos-input rounded-xl px-3.5 py-2.5 text-xs"
                />
                <input
                  type="text"
                  required
                  value={dUrl}
                  onChange={(e) => setDUrl(e.target.value)}
                  placeholder="Tautan Google Drive / PDF / URL dokumen"
                  className="macos-input rounded-xl px-3.5 py-2.5 text-xs sm:col-span-2"
                />
                <input
                  type="text"
                  value={dSummary}
                  onChange={(e) => setDSummary(e.target.value)}
                  placeholder="Ringkasan singkat isi dokumen"
                  className="macos-input rounded-xl px-3.5 py-2.5 text-xs sm:col-span-2"
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={busy}
                  className="btn-purple-glass inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-semibold"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Simpan ke Arsip
                </button>
              </div>
            </form>
          )}

          {/* Filter & Sortir Arsip & Notulensi */}
          <div className="liquid-glass-subtle rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {DOC_CATEGORIES.map((cat) => {
                  const count =
                    cat === "SEMUA"
                      ? documents.length
                      : documents.filter((d) => d.category === cat).length;
                  const active = docCategoryFilter === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setDocCategoryFilter(cat)}
                      className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                        active
                          ? "btn-purple-glass"
                          : "bg-white/80 text-slate-700 hover:text-violet-800"
                      }`}
                    >
                      {cat === "SEMUA" ? "Semua" : cat} ({count})
                    </button>
                  );
                })}
              </div>

              {(docCategoryFilter !== "SEMUA" ||
                docSearch.trim() !== "" ||
                docMonthFilter !== "" ||
                docSortBy !== "date_desc") && (
                <button
                  type="button"
                  onClick={() => {
                    setDocCategoryFilter("SEMUA");
                    setDocSearch("");
                    setDocMonthFilter("");
                    setDocSortBy("date_desc");
                  }}
                  className="text-[11px] font-semibold text-rose-600 hover:underline"
                >
                  Reset Filter
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={docSearch}
                  onChange={(e) => setDocSearch(e.target.value)}
                  placeholder="Cari judul notulensi, ringkasan, pengunggah..."
                  className="macos-input w-full rounded-xl py-2 pl-8 pr-3 text-xs"
                />
              </div>
              <input
                type="month"
                value={docMonthFilter}
                onChange={(e) => setDocMonthFilter(e.target.value)}
                aria-label="Filter Bulan Dokumen"
                title="Filter menurut bulan"
                className="macos-input rounded-xl px-3 py-2 font-mono text-xs"
              />
              <select
                value={docSortBy}
                onChange={(e) =>
                  setDocSortBy(
                    e.target.value as
                      | "date_desc"
                      | "date_asc"
                      | "title_asc"
                      | "category_asc"
                  )
                }
                aria-label="Urutkan Dokumen"
                className="macos-input rounded-xl px-3 py-2 text-xs font-semibold"
              >
                <option value="date_desc">Sortir: Tanggal Terbaru</option>
                <option value="date_asc">Sortir: Tanggal Terlama</option>
                <option value="title_asc">Sortir: Judul (A–Z)</option>
                <option value="category_asc">Sortir: Kategori</option>
              </select>
            </div>
          </div>

          {filteredDocuments.length === 0 ? (
            <div className="liquid-glass rounded-3xl p-8 text-center">
              <p className="text-sm font-bold text-slate-800">
                Tidak ada dokumen atau notulensi yang cocok.
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Ubah filter kategori, bulan, atau kata kunci pencarian.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {filteredDocuments.map((doc) => (
                <div
                  key={doc.id}
                  className="liquid-glass-subtle flex flex-col justify-between gap-3 rounded-2xl p-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-violet-600/12 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-violet-800">
                        {doc.category}
                      </span>
                      <span className="font-mono text-[10px] text-slate-500">
                        {doc.date}
                      </span>
                    </div>
                    <h4 className="mt-2 text-sm font-bold text-slate-900">
                      {doc.title}
                    </h4>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">
                      {doc.summary}
                    </p>
                  </div>
                  <div className="flex items-center justify-between border-t border-violet-200/40 pt-3">
                    <span className="text-[11px] text-slate-500">
                      Oleh: {doc.uploadedBy}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <a
                        href={doc.url}
                        target={doc.url.startsWith("http") ? "_blank" : undefined}
                        rel={doc.url.startsWith("http") ? "noopener noreferrer" : undefined}
                        className="btn-purple-glass inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold"
                      >
                        Buka
                        <ExternalLink className="h-3 w-3" />
                      </a>
                      {isAdminOrAbove && (
                        <button
                          type="button"
                          onClick={() => handleDeleteDoc(doc)}
                          className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 4. KALENDER AGENDA */}
      {subTab === "kalender" && (
        <div className="tab-panel-enter space-y-5">
          {isAdminOrAbove && (
            <form
              onSubmit={handleAddAgenda}
              className="liquid-glass rounded-3xl p-5 space-y-3"
            >
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                <CalendarDays className="h-4 w-4 text-violet-700" />
                Tambah Jadwal ke Kalender Agenda HMSI
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <input
                  type="text"
                  required
                  value={agTitle}
                  onChange={(e) => setAgTitle(e.target.value)}
                  placeholder="Nama Agenda / Rapat / Proker"
                  className="macos-input rounded-xl px-3.5 py-2 text-xs sm:col-span-2"
                />
                <input
                  type="date"
                  required
                  value={agDate}
                  onChange={(e) => setAgDate(e.target.value)}
                  className="macos-input rounded-xl px-3.5 py-2 text-xs"
                />
                <select
                  value={agBidang}
                  onChange={(e) => setAgBidang(e.target.value as BidangCode | "SEMUA")}
                  className="macos-input rounded-xl px-3.5 py-2 text-xs font-semibold"
                >
                  <option value="SEMUA">Seluruh Bidang</option>
                  <option value="BPH">BPH</option>
                  <option value="PSDM">PSDM</option>
                  <option value="BKS">BKS</option>
                  <option value="HUMAS">HUMAS</option>
                  <option value="BEKRAF">BEKRAF</option>
                  <option value="MEDINKOM">MEDINKOM</option>
                  <option value="CALON">Calon Pengurus (Maba)</option>
                </select>
                <input
                  type="time"
                  value={agStart}
                  onChange={(e) => setAgStart(e.target.value)}
                  className="macos-input rounded-xl px-3.5 py-2 text-xs"
                />
                <input
                  type="time"
                  value={agEnd}
                  onChange={(e) => setAgEnd(e.target.value)}
                  className="macos-input rounded-xl px-3.5 py-2 text-xs"
                />
                <select
                  value={agType}
                  onChange={(e) => setAgType(e.target.value as AgendaEvent["type"])}
                  className="macos-input rounded-xl px-3.5 py-2 text-xs font-semibold"
                >
                  <option value="Agenda">Agenda</option>
                  <option value="Proker">Proker</option>
                  <option value="Rapat">Rapat</option>
                </select>
                <input
                  type="text"
                  value={agLoc}
                  onChange={(e) => setAgLoc(e.target.value)}
                  placeholder="Lokasi"
                  className="macos-input rounded-xl px-3.5 py-2 text-xs"
                />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={agDesc}
                  onChange={(e) => setAgDesc(e.target.value)}
                  placeholder="Deskripsi singkat agenda"
                  className="macos-input flex-1 min-w-[200px] rounded-xl px-3.5 py-2 text-xs"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="btn-purple-glass inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-semibold"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Tambah Agenda
                </button>
              </div>
            </form>
          )}

          <AgendaCalendar agendas={agendas} />

          {isAdminOrAbove && agendas.length > 0 && (
            <div className="space-y-2">
              <p className="font-mono text-[11px] font-semibold uppercase text-slate-500">
                Kelola Jadwal Terdaftar ({agendas.length})
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {agendas.map((ag) => (
                  <div
                    key={ag.id}
                    className="liquid-glass-subtle flex items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-bold text-slate-900">{ag.title}</p>
                      <p className="font-mono text-[10px] text-slate-500">
                        {ag.date} · {ag.startTime} WIB · {ag.bidang}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteAgenda(ag)}
                      className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 5. SERTIFIKAT */}
      {subTab === "sertifikat" && (
        <div className="tab-panel-enter space-y-5">
          <div className="liquid-glass-subtle flex flex-wrap items-center justify-between gap-2 rounded-2xl p-4 text-xs">
            <span className="text-slate-600">
              Terbitkan nomor sertifikat resmi agar peserta dapat memverifikasi keasliannya di halaman{" "}
              <Link href="/sertifikat" className="font-bold text-violet-700 hover:underline">
                /sertifikat
              </Link>
              .
            </span>
            <Link
              href="/sertifikat"
              className="liquid-glass inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 font-semibold text-violet-800"
            >
              Buka Halaman Cek Sertifikat
              <ExternalLink className="h-3 w-3" />
            </Link>
          </div>

          {isAdminOrAbove && (
            <form
              onSubmit={handleAddCert}
              className="liquid-glass rounded-3xl p-5 space-y-3"
            >
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                <Award className="h-4 w-4 text-violet-700" />
                Terbitkan Nomor Sertifikat Baru
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <input
                  type="text"
                  required
                  value={cNumber}
                  onChange={(e) => setCNumber(e.target.value)}
                  placeholder="Nomor Sertifikat (mis. HMSI/CERT/2026/003)"
                  className="macos-input rounded-xl px-3.5 py-2 font-mono text-xs uppercase"
                />
                <input
                  type="text"
                  required
                  value={cName}
                  onChange={(e) => setCName(e.target.value)}
                  placeholder="Nama Penerima"
                  className="macos-input rounded-xl px-3.5 py-2 text-xs"
                />
                <input
                  type="text"
                  value={cNpm}
                  onChange={(e) => setCNpm(e.target.value)}
                  placeholder="NPM (Opsional)"
                  className="macos-input rounded-xl px-3.5 py-2 font-mono text-xs"
                />
                <input
                  type="text"
                  required
                  value={cEvent}
                  onChange={(e) => setCEvent(e.target.value)}
                  placeholder="Nama Kegiatan / Seminar / Workshop"
                  className="macos-input rounded-xl px-3.5 py-2 text-xs sm:col-span-2"
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={cRole}
                    onChange={(e) => setCRole(e.target.value as CertRole)}
                    className="macos-input rounded-xl px-3 py-2 text-xs font-semibold"
                  >
                    <option value="Peserta">Peserta</option>
                    <option value="Panitia">Panitia</option>
                    <option value="Pemateri">Pemateri</option>
                    <option value="Pengurus">Pengurus</option>
                  </select>
                  <input
                    type="text"
                    value={cBidang}
                    onChange={(e) => setCBidang(e.target.value)}
                    placeholder="Bidang"
                    className="macos-input rounded-xl px-3 py-2 text-xs"
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={busy}
                  className="btn-purple-glass inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-semibold"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Daftarkan Sertifikat
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
            {certs.map((c) => (
              <div
                key={c.id}
                className="liquid-glass-subtle flex items-start justify-between gap-3 rounded-2xl p-4 text-xs"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-mono font-bold text-violet-700">
                      {c.certNumber}
                    </span>
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-800">
                      {c.role}
                    </span>
                  </div>
                  <p className="mt-1.5 font-bold text-slate-900">{c.recipientName}</p>
                  <p className="mt-0.5 text-slate-600">{c.eventName}</p>
                  <p className="mt-0.5 font-mono text-[10px] text-slate-500">
                    {c.issuedDate} · Bidang {c.bidang}
                  </p>
                </div>
                {isAdminOrAbove && (
                  <button
                    type="button"
                    onClick={() => handleDeleteCert(c)}
                    className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50 shrink-0"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 6. MERCH BEKRAF */}
      {subTab === "merch" && (
        <div className="tab-panel-enter space-y-5">
          <div className="liquid-glass-subtle flex flex-wrap items-center justify-between gap-2 rounded-2xl p-4 text-xs">
            <span className="text-slate-600">
              Kelola etalase Kemeja SI, PDH, dan merchandise Bidang BEKRAF yang tampil di{" "}
              <Link href="/merch" className="font-bold text-violet-700 hover:underline">
                /merch
              </Link>
              .
            </span>
            <Link
              href="/merch"
              className="liquid-glass inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 font-semibold text-violet-800"
            >
              Lihat Etalase Publik
              <ExternalLink className="h-3 w-3" />
            </Link>
          </div>

          {!canManageMerch && (
            <div className="liquid-glass-subtle flex items-center gap-2.5 rounded-2xl border border-amber-200/70 bg-amber-50/55 px-4 py-3 text-xs text-amber-950">
              <Lock className="h-4 w-4 shrink-0 text-amber-700" />
              <span>
                <strong>Mode Lihat Saja:</strong> Penambahan, perubahan status, dan penghapusan etalase merchandise hanya dapat dilakukan oleh pengurus{" "}
                <strong>Bidang BEKRAF</strong>.
              </span>
            </div>
          )}

          {canManageMerch && (
            <form
              onSubmit={handleAddMerch}
              className="liquid-glass rounded-3xl p-5 space-y-3"
            >
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                <ShoppingBag className="h-4 w-4 text-violet-700" />
                Tambah Produk Merchandise BEKRAF
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <input
                  type="text"
                  required
                  value={mName}
                  onChange={(e) => setMName(e.target.value)}
                  placeholder="Nama Produk (mis. Kemeja SI 2026)"
                  className="macos-input rounded-xl px-3.5 py-2 text-xs sm:col-span-2"
                />
                <select
                  value={mCat}
                  onChange={(e) => setMCat(e.target.value as MerchCategory)}
                  className="macos-input rounded-xl px-3.5 py-2 text-xs font-semibold"
                >
                  <option value="PDH & Kemeja">PDH & Kemeja</option>
                  <option value="Apparel">Apparel</option>
                  <option value="Aksesoris">Aksesoris</option>
                  <option value="Layanan Kreatif">Layanan Kreatif</option>
                </select>
                <input
                  type="number"
                  required
                  value={mPrice}
                  onChange={(e) => setMPrice(e.target.value)}
                  placeholder="Harga (Rp)"
                  className="macos-input rounded-xl px-3.5 py-2 font-mono text-xs"
                />
                <select
                  value={mStatus}
                  onChange={(e) => setMStatus(e.target.value as MerchStatus)}
                  className="macos-input rounded-xl px-3.5 py-2 text-xs font-semibold"
                >
                  <option value="Pre-Order Dibuka">Pre-Order Dibuka</option>
                  <option value="Ready Stock">Ready Stock</option>
                  <option value="PO Ditutup">PO Ditutup</option>
                </select>
                <input
                  type="text"
                  value={mSizes}
                  onChange={(e) => setMSizes(e.target.value)}
                  placeholder="Ukuran (pisah koma: S, M, L, XL)"
                  className="macos-input rounded-xl px-3.5 py-2 text-xs"
                />
                <div className="flex gap-2 sm:col-span-2">
                  <input
                    type="text"
                    value={mImage}
                    onChange={(e) => setMImage(e.target.value)}
                    placeholder="URL Gambar Produk"
                    className="macos-input flex-1 rounded-xl px-3.5 py-2 text-xs"
                  />
                  <label className="liquid-glass inline-flex cursor-pointer items-center gap-1 rounded-xl px-3 py-2 text-xs font-semibold text-violet-800 shrink-0">
                    {uploadingMerch ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    Unggah
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleUploadMerchImg(f);
                        e.target.value = "";
                      }}
                    />
                  </label>
                </div>
                <input
                  type="text"
                  value={mDesc}
                  onChange={(e) => setMDesc(e.target.value)}
                  placeholder="Deskripsi bahan, bordir, & detail produk"
                  className="macos-input rounded-xl px-3.5 py-2 text-xs sm:col-span-4"
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={busy}
                  className="btn-purple-glass inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-semibold"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Tambah Produk
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {merchList.map((m) => (
              <div
                key={m.id}
                className="liquid-glass-subtle flex items-start justify-between gap-3 rounded-2xl p-4 text-xs"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <img
                    src={m.image}
                    alt={m.name}
                    loading="lazy"
                    decoding="async"
                    className="h-14 w-16 shrink-0 rounded-xl object-cover"
                  />
                  <div className="min-w-0">
                    <p className="font-bold text-slate-900 line-clamp-1">{m.name}</p>
                    <p className="font-mono font-bold text-violet-700 mt-0.5">
                      {formatRp(m.price)} · {m.category}
                    </p>
                    <span className="mt-1 inline-block rounded-full bg-violet-600/12 px-2 py-0.5 font-mono text-[10px] font-semibold text-violet-800">
                      {m.status}
                    </span>
                  </div>
                </div>
                {canManageMerch && (
                  <div className="flex shrink-0 flex-col gap-1 items-end">
                    <button
                      type="button"
                      onClick={() => handleToggleMerchStatus(m)}
                      className="liquid-glass rounded-full px-2.5 py-1 text-[10px] font-semibold text-violet-800"
                    >
                      Ganti Status
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteMerch(m)}
                      className="rounded-lg p-1 text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
