import type { SafePengurus } from "@/lib/db";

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
