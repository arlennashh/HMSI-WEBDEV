# UPGRADE PLAN — Audit Arsitektur & Rencana Peningkatan Website HMSI USB YPKP Bandung

> **Status:** Hasil Audit Read-Only (Belum ada perubahan kode aplikasi)  
> **Auditor:** Senior Next.js Architect  
> **Repository:** `arlennashh/HMSI-WEBDEV`

---

## 1. Profil Teknis Proyek Saat Ini

| Aspek | Temuan Aktual |
| :--- | :--- |
| **Framework** | **Next.js `^15.3.2`** (`package.json`, terinstal `15.5.29`) + **React `19.1.0`** + **TypeScript `5.8.3`** |
| **Arsitektur Router** | **App Router (`src/app/`)** penuh — tidak ada direktori `pages/` |
| **Styling** | **Tailwind CSS v4** (`@tailwindcss/postcss` `^4.1.7`) + custom global CSS (`src/app/globals.css`, ~813 baris, tema *macOS Liquid Glass* Light/Dark) |
| **Tipografi** | `@fontsource/plus-jakarta-sans` & `@fontsource/jetbrains-mono` (diimpor di `src/app/layout.tsx`) |
| **Sumber Data & Persistensi** | 1. **Seed/Statis:** `src/data/*.ts` (`site.ts`, `bidang.ts`, `programs.ts`, `news.ts`, `gallery.ts`, `aspirations.ts`, `extras.ts`, `visibility.ts`, `heroMedia.ts`, `notifications.ts`)<br>2. **Database Utama (`src/lib/db.ts`, schema v8):** Upstash Redis REST API (production Vercel/Render) dengan fallback JSON lokal `data/hmsi-db.json`<br>3. **Presence Store (`src/lib/presence.ts`):** Key Redis terpisah (`hmsi:presence:v1`) / `data/hmsi-presence.json`<br>4. **Media Storage:** Cloudinary CDN (direct signed upload + Admin API Cloud Library) dengan fallback `public/uploads` & inline base64 |
| **PWA & Keamanan** | Service Worker (`public/sw.js`), Web Push VAPID (`web-push`), Edge Middleware rate-limiter (`src/middleware.ts`), HTTP Security Headers (`next.config.ts`), dan Content Protection (`ContentProtectionGuard.tsx`) |

---

## 2. Hasil Audit Kelemahan Spesifik Next.js

### A. Pemakaian Tag `<img>` Biasa vs `next/image` (Prioritas Tinggi)
- Ditemukan **32 pemakaian tag `<img>` biasa** di 19 file dan **0 pemakaian `next/image`**:
  - Halaman Server Component: `src/app/page.tsx` (L336, L412, L470), `src/app/tentang/page.tsx` (L272), `src/app/berita/[slug]/page.tsx` (L88).
  - Komponen UI publik: `Logo.tsx` (L14), `HeroMediaShowcase.tsx` (L111), `Navbar.tsx` (L248), `PwaInstallPrompt.tsx` (L66), `NewsClient.tsx` (L78), `ProgramsClient.tsx` (L188, L298), `MerchClient.tsx` (L115, L220), `GalleryClient.tsx` (L89, L159), `BidangExplorer.tsx` (L34).
  - Komponen Portal/Admin: `PortalClient.tsx` (5x), `CmsManagerPanel.tsx` (3x), `HeroMediaEditor.tsx` (2x), `ProfileSettingsPanel.tsx` (2x), `PortalOrgPanel.tsx` (1x), `ActiveUsersPanel.tsx` (1x), `MacDialogProvider.tsx` (1x).
- `next.config.ts` saat ini memasang `images: { unoptimized: true }` tanpa `remotePatterns` (`res.cloudinary.com`), sehingga optimasi otomatis Next.js (AVIF/WebP, responsive `sizes`, pencegahan CLS, `priority` pada gambar LCP Hero) belum dimanfaatkan.
- **Catatan Teknis:** Untuk gambar dinamis `data:image/...;base64` atau `blob:` preview lokal (upload inline), `next/image` tetap perlu prop `unoptimized` khusus pada URL `data:`/`blob:`, sedangkan gambar publik (`/images/*` dan `https://res.cloudinary.com/*`) ideal memakai `next/image` teroptimasi.

### B. Pemakaian `'use client'` Berlebihan & Ukuran Bundle (Prioritas Sedang–Tinggi)
- Total **37 file** menggunakan direktif `'use client'`.
- **Kandidat langsung menjadi Server Component (tidak butuh `'use client'`):**
  1. `src/app/template.tsx` — **0 hooks & 0 event handler**, hanya membungkus `<div className="page-enter">{children}</div>`.
  2. `src/components/Footer.tsx` — memakai `'use client'` **hanya** untuk `useVisibility()`, padahal `initialVisibility` sudah dibaca di Server Component `src/app/layout.tsx` dan dapat diteruskan sebagai props (atau cukup isolasi bagian link dinamisnya saja).
- **Monolit Client Component yang membebani bundle `/portal` (`129 kB` First Load JS):**
  - `src/components/PortalClient.tsx` (~3.100+ baris), `src/components/PortalOrgPanel.tsx` (~1.600 baris), dan `src/components/CmsManagerPanel.tsx` (~1.250 baris) menumpuk banyak state & form dalam satu file client besar; perlu dipecah bertahap menjadi sub-komponen dengan lazy `next/dynamic`.

### C. Potensi Hydration Mismatch, Responsivitas Mobile & UI (Prioritas Tinggi)
1. **Hydration Mismatch & Dark Mode FOUC:**
   - Tag `<html>` di `src/app/layout.tsx` **belum memiliki `suppressHydrationWarning`**, padahal `ThemeProvider.tsx` dan `ContentProtectionGuard.tsx` memodifikasi class (`dark`, `superadmin-unlocked`) dan inline style pada `document.documentElement` di sisi client.
   - Tidak ada blocking inline theme script sebelum hydration sehingga pengguna Dark Mode berisiko melihat kilatan terang (*FOUC*) sesaat.
   - Inisialisasi tanggal langsung memakai `new Date()` di dalam `useState(...)` pada `PortalClient.tsx` (L379) dan `PortalOrgPanel.tsx` (L155, L158, L262, L350) serta `toLocaleDateString("id-ID")` saat render (`PortalOrgPanel.tsx` L658) berisiko hydration mismatch jika tanggal UTC server Vercel berbeda dengan tanggal WIB pengguna (pukul `00:00–07:00 WIB`).
2. **Responsivitas Mobile & UX:**
   - Di layar sempit (`< 380px`), tumpukan elemen tetap (`MacMenuBar`, `Navbar`, `MobileGlassDock`, `PwaInstallPrompt`) berpotensi saling menumpuk konten bawah jika padding `pb-24` tidak disesuaikan.
   - `src/app/globals.css` (813 baris) memakai banyak layer `backdrop-filter`; perlu audit kontras teks Dark Mode dan ukuran *tap target* minimum (`44×44px`) di tombol-tombol kecil (`h-6 w-6` / `h-8 w-8`).
   - Belum ada `src/app/loading.tsx` (streaming skeleton) dan `src/app/error.tsx` (error boundary ramah pengguna).

### D. Kekurangan SEO & Metadata (Prioritas Tinggi)
- **Yang sudah baik:** `src/app/layout.tsx` dan 11 halaman sudah memiliki `export const metadata` (serta `generateMetadata` dinamis di `src/app/berita/[slug]/page.tsx`).
- **Yang masih kurang:**
  1. **Belum ada `src/app/sitemap.ts`** — Google tidak mendapat daftar URL statis + dinamis (`/berita/[slug]`).
  2. **Belum ada `src/app/robots.ts`** — rute privat/utilitas (`/portal`, `/login`, `/api/`, `/offline`) belum diblokir dari indeksasi mesin pencari.
  3. **Belum ada `robots: { index: false, follow: false }`** pada metadata halaman `/portal`, `/login`, dan `/offline`.
  4. **Belum ada `alternates.canonical`** pada halaman publik dan **belum ada JSON-LD Structured Data** (`Organization`, `NewsArticle`, `Event`) untuk Rich Results Google.
  5. `src/app/page.tsx` belum mengekspor metadata spesifik halaman beranda (canonical & title/description eksplisit).

### E. Audit Dependensi (`package.json`)
- **Seluruh 7 dependensi runtime terpakai** (tidak ada library tidak terpakai):
  - `@fontsource/plus-jakarta-sans`, `@fontsource/jetbrains-mono` → `src/app/layout.tsx`
  - `jsqr` → `src/components/QrScannerBox.tsx`
  - `lucide-react` → 35+ komponen & halaman
  - `qrcode` → `src/app/api/auth/qr/route.ts`, `src/app/api/absensi/[id]/qr/route.ts`
  - `web-push` → `src/lib/push.ts`
  - `xlsx` → `src/lib/exportExcel.ts`, `PortalClient.tsx`, `PortalOrgPanel.tsx`
- **Risiko Keamanan / Usang:**
  - **`xlsx` (`^0.18.5`)** di npm registry sudah **tidak lagi diperbarui sejak 2022** dan memiliki kerentanan keamanan terkenal (*Prototype Pollution* & *ReDoS*, `high severity` di `npm audit`). Disarankan migrasi aman ke `exceljs` pada fase Logic/Security.
  - **`@fontsource/*`** (opsional) dapat dipertahankan untuk kestabilan offline/build lokal, atau dimigrasi ke `next/font/google` jika ingin otomatis subsetting font.

---

## 3. Baseline Checklist (Wajib Tetap Jalan — Zero Regression)

### A. Daftar Halaman / Rute Publik & Privat (15 Rute)
- [ ] `/` — Beranda (Hero Foto/Video/YouTube dinamis, Stats, Preview Tentang, 5 Bidang, Proker, Merch, Berita)
- [ ] `/tentang` — Profil HMSI, Visi/Misi GBHPK, Struktur Pimpinan
- [ ] `/bidang` — Eksplorasi 5 Bidang Kerja resmi
- [ ] `/departemen` — Redirect permanen/server ke `/bidang`
- [ ] `/proker` — Daftar Program Kerja + modal pendaftaran peserta
- [ ] `/merch` — Etalase Merchandise Bidang BEKRAF + order WhatsApp
- [ ] `/berita` — Daftar berita/publikasi + filter kategori & pencarian
- [ ] `/berita/[slug]` — Detail artikel berita dinamis + OpenGraph metadata
- [ ] `/galeri` — Galeri dokumentasi kegiatan + lightbox
- [ ] `/aspirasi` — Kotak Aspirasi publik + pelacakan kode tiket
- [ ] `/sertifikat` — Verifikasi keaslian sertifikat kegiatan
- [ ] `/kontak` — Form kontak & informasi sekretariat
- [ ] `/login` — Login pengurus/calon pengurus (Password & Scan Barcode QR 30 detik)
- [ ] `/portal` — Portal Pengurus: Absensi & Scan QR 30 detik (filter Waktu/Kategori/Bidang/Sortir + scope Khusus Pengurus/Bidang/Semua), Kartu Barcode Login, Database Pengurus, Organisasi (Pendaftar, Kas & Keuangan khusus Ariena/Bendahara Umum, Arsip & Notulensi dengan filter/sortir, Kalender Agenda, Sertifikat, Merch khusus BEKRAF), Notifikasi & Push terarah, Pengguna Aktif (Superadmin), Kelola Konten CMS (termasuk Beranda Foto/Video + Cloud Media Library multi-hapus & rename), Hide / Mode MABA, Profil Saya, Riwayat Kehadiran
- [ ] `/offline` — Halaman fallback PWA saat koneksi terputus

### B. Endpoint API & Infrastruktur (26+ Route)
- [ ] Auth: `/api/auth/login`, `/api/auth/logout`, `/api/auth/me`, `/api/auth/qr`
- [ ] Absensi: `/api/absensi` (termasuk auto-push sesuai audience), `/api/absensi/[id]`, `/api/absensi/[id]/qr`, `/api/absensi/checkin`
- [ ] Organisasi & Publik: `/api/pengurus`, `/api/pengurus/[id]`, `/api/profile`, `/api/proker/register`, `/api/keuangan` (khusus Bendahara Umum), `/api/dokumen`, `/api/agenda`, `/api/sertifikat`, `/api/aspirasi`, `/api/kontak`, `/api/visibility`, `/api/health`
- [ ] CMS & Cloud Media: `/api/cms/hero`, `/api/cms/berita`, `/api/cms/proker`, `/api/cms/galeri`, `/api/cms/merch` (khusus BEKRAF), `/api/upload`, `/api/upload/sign`, `/api/media/library` (GET/POST/PATCH rename/DELETE bulk)
- [ ] PWA, Notifikasi & Keamanan: `/api/notifications` (login-only, targeted, per-user dismiss), `/api/push/public-key`, `/api/push/subscribe`, `/api/presence` (Superadmin active users), `public/sw.js`, `src/app/manifest.ts`, `src/middleware.ts`

---

## 4. Pembagian Scope File Ketat (Anti-Konflik Multi-Agent)

Agar **Agent UI/UX** dan **Agent Logic/SEO** dapat bekerja paralel tanpa bentrok (*merge conflict*), setiap agent **HANYA** boleh menyentuh file di scope masing-masing:

### Scope 1 — Agent UI/UX (Visual, Responsivitas, `next/image` di UI, Aksesibilitas)
**Boleh mengubah:**
- `src/app/globals.css` (kontras dark mode, tap target mobile, safe-area spacing)
- `src/app/template.tsx` (hapus `'use client'` yang tidak perlu)
- `src/app/loading.tsx` *(baru — skeleton loading global)*
- `src/app/error.tsx` *(baru — error boundary UI)*
- Komponen presentasi & UI publik:
  - `src/components/Logo.tsx`
  - `src/components/Navbar.tsx`
  - `src/components/Footer.tsx` *(refactor agar tidak butuh `'use client'` berlebih)*
  - `src/components/MobileGlassDock.tsx`
  - `src/components/DesktopMacDock.tsx`
  - `src/components/MacMenuBar.tsx`
  - `src/components/SectionHeader.tsx`
  - `src/components/PageHero.tsx`
  - `src/components/HeroMediaShowcase.tsx`
  - `src/components/BidangExplorer.tsx`
  - `src/components/NewsClient.tsx`
  - `src/components/ProgramsClient.tsx`
  - `src/components/MerchClient.tsx`
  - `src/components/GalleryClient.tsx`
  - `src/components/AspirationClient.tsx`
  - `src/components/ContactClient.tsx`
  - `src/components/CertificateVerifyClient.tsx`
  - `src/components/PwaInstallPrompt.tsx`

**Dilarang mengubah:** `src/app/api/**`, `src/lib/**`, `src/middleware.ts`, `next.config.ts`, `package.json`, `src/app/sitemap.ts`, `src/app/robots.ts`, serta file `src/app/**/page.tsx` (kecuali migrasi JSX `<img>` yang dikoordinasikan setelah Agent Logic/SEO selesai).

---

### Scope 2 — Agent Logic/SEO (Metadata, Sitemap/Robots, Hydration Fix, Config & Dependensi)
**Boleh mengubah:**
- `next.config.ts` (konfigurasi `images.remotePatterns` untuk Cloudinary & evaluasi `unoptimized`)
- `package.json` & `package-lock.json` (hanya jika migrasi `xlsx` → `exceljs` atau patch minor aman)
- `src/app/sitemap.ts` *(baru — sitemap statis + dinamis `/berita/[slug]`)*
- `src/app/robots.ts` *(baru — allow halaman publik, disallow `/portal`, `/login`, `/api/`, `/offline`)*
- `src/app/layout.tsx` (tambah `suppressHydrationWarning` di `<html>`, inline anti-FOUC theme script, JSON-LD `Organization`)
- `src/app/**/page.tsx` (penambahan `alternates.canonical`, `robots: { index: false }` untuk `/portal`, `/login`, `/offline`, serta JSON-LD `NewsArticle` di `src/app/berita/[slug]/page.tsx`)
- Perbaikan hydration mismatch & keamanan data:
  - `src/components/ThemeProvider.tsx`
  - `src/components/PortalClient.tsx` *(hanya perbaikan inisialisasi `new Date()` agar hydration-safe)*
  - `src/components/PortalOrgPanel.tsx` *(hanya perbaikan inisialisasi `new Date()` agar hydration-safe)*
  - `src/lib/exportExcel.ts` *(jika migrasi dari `xlsx` ke `exceljs`)*

**Dilarang mengubah:** `src/app/globals.css` dan komponen UI presentasi di Scope 1.

---

### Kontrak Koordinasi (Shared Boundary)
1. **`next.config.ts` (`images.remotePatterns`)** harus disiapkan oleh **Agent Logic/SEO** *sebelum* **Agent UI/UX** mengganti `<img>` ke `next/image` pada gambar Cloudinary.
2. **Props `Footer` / `RootLayout`**: Jika `Footer.tsx` diubah menjadi Server Component yang menerima `visibility`, Agent Logic/SEO meneruskan `visibility={initialVisibility}` di `src/app/layout.tsx` setelah tanda tangan props disepakati.
3. Setiap perubahan wajib lulus `npm run typecheck && npm run build` sebelum commit.

---

## 5. Keputusan Arsitektur Tegas

1. **JANGAN Migrasi Router:** Proyek **sudah 100% menggunakan Next.js App Router (`src/app/`)** dan tidak memiliki `pages/`. Tidak ada migrasi router yang perlu dilakukan.
2. **JANGAN Upgrade Major Version Next.js atau React:** Tetap gunakan **Next.js `15.x`** dan **React `19.1.x`**. Upgrade major ke versi lebih tinggi tidak diperlukan saat ini dan berisiko memutus kompatibilitas Tailwind v4, `web-push`, atau middleware. Pembaruan yang diperbolehkan hanyalah patch keamanan dalam seri `15.5.x` jika dibutuhkan, dengan langkah aman:
   - Backup/tag commit stabil saat ini (`6f430fc`).
   - Jalankan `npm run typecheck && npm run build`.
   - Uji seluruh item pada **Baseline Checklist** (terutama Login QR, Absensi, Cloudinary upload, dan Push Notification) sebelum push ke `main`.
3. **Pertahankan Arsitektur Data Hybrid (Upstash Redis + Fallback Lokal):** Jangan ganti lapisan `src/lib/db.ts` dan `src/lib/presence.ts` selama fase upgrade UI/SEO agar data produksi HMSI di Upstash Redis tidak terganggu.
