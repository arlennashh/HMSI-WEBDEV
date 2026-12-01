import type { AttendanceSession, SafePengurus } from "@/lib/db";

/**
 * Kas & Keuangan HANYA dapat diedit oleh Ariena Amarantha selaku Bendahara Umum.
 */
export function canEditKas(
  user: Pick<SafePengurus, "nama" | "jabatan" | "npm" | "npp"> | null | undefined
): boolean {
  if (!user) return false;
  const nama = (user.nama || "").toLowerCase();
  const jabatan = (user.jabatan || "").toLowerCase();
  return (
    jabatan.includes("bendahara umum") ||
    nama.includes("ariena") ||
    user.npm === "2116251016" ||
    user.npp === "1.3.25.06.07"
  );
}

/**
 * Etalase Merch BEKRAF HANYA dapat diedit oleh pengurus Bidang BEKRAF.
 */
export function canEditMerch(
  user: Pick<SafePengurus, "bidang"> | null | undefined
): boolean {
  if (!user) return false;
  return user.bidang === "BEKRAF";
}

/**
 * Menentukan apakah seorang pengguna merupakan peserta yang berhak mengikuti sesi absensi:
 * - SEMUA (tanpa excludeCalon): semua pengurus aktif + calon pengurus
 * - PENGURUS (atau excludeCalon): hanya pengurus aktif (bukan calon_pengurus)
 * - Bidang spesifik (BPH/PSDM/BKS/HUMAS/BEKRAF/MEDINKOM/CALON): hanya anggota bidang tersebut
 */
export function isUserEligibleForSession(
  session: Pick<AttendanceSession, "bidang" | "excludeCalon">,
  user: Pick<SafePengurus, "role" | "bidang">
): boolean {
  const isCalon = user.role === "calon_pengurus";
  if (session.bidang === "PENGURUS" || session.excludeCalon) {
    return !isCalon;
  }
  if (session.bidang === "SEMUA") {
    return true;
  }
  return user.bidang === session.bidang;
}

/**
 * Menentukan apakah sesi absensi boleh ditampilkan ke pengguna:
 * - Superadmin dapat melihat semua sesi untuk pengawasan.
 * - Pembuat sesi dapat melihat sesi yang dibuatnya.
 * - Pengguna lain hanya melihat sesi yang sesuai scope-nya (Semua / Pengurus / Bidangnya sendiri).
 */
export function canUserViewSession(
  session: Pick<AttendanceSession, "bidang" | "excludeCalon" | "createdBy">,
  user: Pick<SafePengurus, "id" | "role" | "bidang">
): boolean {
  if (user.role === "superadmin") return true;
  if (session.createdBy && session.createdBy === user.id) return true;
  return isUserEligibleForSession(session, user);
}
