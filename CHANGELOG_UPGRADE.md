# CHANGELOG UPGRADE — Website HMSI USB YPKP Bandung

> **Versi Next.js:** `15.5.29` (App Router `src/app/`) · **React:** `19.1.0` · **TypeScript:** `5.8.3`  
> **Status QA:** Lulus `npm run lint`, `npx tsc --noEmit`, `npm run build`, dan HTTP Smoke Test seluruh rute Baseline Checklist (`UPGRADE_PLAN.md`).

---

## 1. Perbaikan yang Sudah Selesai

### A. UI/UX, Responsivitas Mobile & Performa Frontend
- **Migrasi `<img>` ke `next/image` (`SmartImage`)**: Membuat wrapper [`SmartImage`](src/components/SmartImage.tsx) dengan konfigurasi `formats: ["image/avif", "image/webp"]` dan `remotePatterns` (`res.cloudinary.com`, `lh3.googleusercontent.com`, `i.ytimg.com`) di [`next.config.ts`](next.config.ts), serta fallback otomatis `unoptimized` untuk `data:`, `blob:`, `.svg`, dan host eksternal lain agar tidak memicu runtime error domain.
- **Migrasi ke `next/font/google`**: Mengganti `@fontsource/plus-jakarta-sans` dan `@fontsource/jetbrains-mono` ke `next/font/google` di [`src/app/layout.tsx`](src/app/layout.tsx) untuk menghilangkan *layout shift* (CLS) dan menghapus 2 paket font lama dari `package.json`.
- **Pencegahan FOUC & Hydration Mismatch**: Menambahkan `suppressHydrationWarning` serta script inline anti-FOUC tema Dark/Light di [`src/app/layout.tsx`](src/app/layout.tsx); memperbaiki inisialisasi `new Date()` di dalam `useState()` pada [`PortalClient.tsx`](src/components/PortalClient.tsx) dan [`PortalOrgPanel.tsx`](src/components/PortalOrgPanel.tsx) agar aman dari perbedaan zona waktu server/client.
- **Loading & Error Boundary Global**: Menambahkan [`src/app/loading.tsx`](src/app/loading.tsx) dan [`src/app/error.tsx`](src/app/error.tsx).
- **Optimasi Mobile (375px) & Aksesibilitas**: Merapikan spacing safe-area, kontras teks, dan hierarki tipografi di [`src/app/globals.css`](src/app/globals.css), [`MobileGlassDock.tsx`](src/components/MobileGlassDock.tsx), [`PageHero.tsx`](src/components/PageHero.tsx), dan [`SectionHeader.tsx`](src/components/SectionHeader.tsx).
- **Pengurangan `'use client'`**: Menghapus direktif `'use client'` yang tidak diperlukan pada [`src/app/template.tsx`](src/app/template.tsx).

### B. SEO, Metadata & Structured Data
- **Sitemap & Robots Standar Next.js**: Menambahkan [`src/app/sitemap.ts`](src/app/sitemap.ts) (`/sitemap.xml` dinamis mengikuti visibilitas halaman & daftar artikel `/berita/[slug]`) dan [`src/app/robots.ts`](src/app/robots.ts) (`/robots.txt` mengizinkan halaman publik dan memblokir `/portal`, `/login`, `/api/`, `/offline`).
- **Metadata & OpenGraph Lengkap**: Menambahkan `alternates.canonical` dan `openGraph` pada seluruh halaman publik (`/`, `/tentang`, `/bidang`, `/proker`, `/merch`, `/berita`, `/berita/[slug]`, `/galeri`, `/aspirasi`, `/sertifikat`, `/kontak`) menggunakan helper [`src/lib/siteUrl.ts`](src/lib/siteUrl.ts).
- **No-Index Halaman Privat**: Menambahkan `robots: { index: false, follow: false }` pada `/portal`, `/login`, dan `/offline` ([`src/app/offline/layout.tsx`](src/app/offline/layout.tsx)).
- **JSON-LD Structured Data**: Menambahkan schema `Organization` di [`src/app/layout.tsx`](src/app/layout.tsx) dan `NewsArticle` di [`src/app/berita/[slug]/page.tsx`](src/app/berita/[slug]/page.tsx).

### C. Keamanan Input API & Kualitas Kode (QA)
- **Validasi Input API**: Memperketat validasi tipe, sanitasi karakter kontrol, whitelist kategori, format email, dan batas panjang payload pada:
  - [`src/app/api/auth/login/route.ts`](src/app/api/auth/login/route.ts) (mencegah DoS pada verifikasi `scrypt`).
  - [`src/app/api/aspirasi/route.ts`](src/app/api/aspirasi/route.ts) (whitelist `AspirationCategory`, panjang judul/isi, zona waktu `Asia/Jakarta`).
  - [`src/app/api/kontak/route.ts`](src/app/api/kontak/route.ts) (validasi regex email & batas panjang field).
- **Audit `NEXT_PUBLIC_`**: Terkonfirmasi tidak ada secret/API key privat yang bocor ke bundle client (hanya `NEXT_PUBLIC_VAPID_PUBLIC_KEY` dan `NEXT_PUBLIC_SITE_URL`).
- **Konfigurasi ESLint & React Hooks**: Menambahkan [`.eslintrc.json`](.eslintrc.json) (`next/core-web-vitals`), menginstal `eslint` + `eslint-config-next`, dan memperbaiki 4 warning `react-hooks/exhaustive-deps` pada [`GalleryClient.tsx`](src/components/GalleryClient.tsx), [`NewsClient.tsx`](src/components/NewsClient.tsx), dan [`ProgramsClient.tsx`](src/components/ProgramsClient.tsx).

---

## 2. Hasil Verifikasi Otomatis

| Pemeriksaan | Hasil | Catatan |
| :--- | :---: | :--- |
| `npm run lint` | **PASS (0 errors)** | 0 warning React Hooks; 15 warning opsional `@next/next/no-img-element` hanya tersisa pada preview/QR internal di panel Portal Admin. |
| `npx tsc --noEmit` | **PASS (0 errors)** | Seluruh tipe TypeScript valid. |
| `npm run build` | **PASS** | 29 static pages + seluruh dynamic/API routes, `/robots.txt`, dan `/sitemap.xml` terbentuk bersih. |
| HTTP Smoke Test (`next start`) | **PASS (19/19 OK)** | Semua 15 rute Baseline Checklist (`/`, `/tentang`, `/bidang`, `/departemen`, `/proker`, `/merch`, `/berita`, `/berita/[slug]`, `/galeri`, `/aspirasi`, `/sertifikat`, `/kontak`, `/login`, `/portal`, `/offline`) + `/robots.txt`, `/sitemap.xml`, `/manifest.webmanifest`, `/api/health` merespons HTTP `200`, 0 error di server log. |
| Validasi Input API | **PASS (3/3 OK)** | Payload invalid pada `/api/auth/login`, `/api/aspirasi`, dan `/api/kontak` ditolak dengan HTTP `400`. |

---

## 3. Daftar Pengujian Manual di Browser (Pre-Release Checklist)

Silakan lakukan pengecekan cepat berikut di browser (Desktop & Mobile 375px) sebelum merilis:

1. **Tampilan Mobile (375px) & Dark/Light Mode**:
   - Buka `/`, `/tentang`, `/bidang`, `/proker`, `/merch`, `/berita`, `/galeri`, `/aspirasi`, `/sertifikat`, `/kontak`.
   - Pastikan tidak ada horizontal scroll, tombol nyaman diklik, dan toggle Dark/Light Mode tidak berkedip (*FOUC*) saat refresh.
   - Cek **DevTools Console**: pastikan **0 hydration warning** dan **0 error `next/image`**.
2. **Hero Beranda & Media**:
   - Pastikan foto/video/YouTube di Hero Beranda tampil rapi, auto-mute berjalan, dan kontrol player sesuai pengaturan CMS.
3. **Alur Login & Portal Pengurus (`/login` & `/portal`)**:
   - Uji login dengan NPM/NPP + password dan login via Scan QR Barcode 30 detik.
   - Uji fitur **Absensi** (buat sesi, filter Waktu/Kategori/Bidang/Sortir, scan QR/manual check-in).
   - Uji pembatasan role: **Kas & Keuangan** (khusus Bendahara Umum), **Merch** (khusus BEKRAF), **Pengguna Aktif** & **Inspect Unlock** (khusus Superadmin).
4. **CMS & Cloud Media Library (Cloudinary)**:
   - Uji upload gambar baru, multi-pilih hapus file, dan ubah nama file di Cloud Media Library.
5. **Formulir Publik & Mode MABA**:
   - Kirim aspirasi di `/aspirasi` lalu lacak kode tiketnya; kirim pesan di `/kontak`; cek verifikasi sertifikat di `/sertifikat`.
   - Aktifkan toggle *Hide / Mode MABA* dari Portal dan pastikan menu di Navbar & Footer ikut menyembunyikan halaman secara real-time.
6. **PWA & Web Push Notification**:
   - Pastikan prompt install PWA muncul normal dan notifikasi push masuk saat ada agenda/absensi baru (khusus akun yang login).
