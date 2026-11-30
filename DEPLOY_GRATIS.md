# Panduan Hosting Gratis (Rp 0) — Website HMSI USB YPKP Bandung

Website ini sudah dioptimasi penuh untuk langsung online **100% gratis** tanpa kartu kredit menggunakan kombinasi:
- **Vercel (Hobby Plan — Gratis selamanya)** · Region otomatis `sin1` (Singapura, latensi tercepat untuk Bandung/Indonesia, **tidak sleep**).
- **Upstash Redis (Free Tier — Gratis 500.000 perintah/bulan)** · Menyimpan permanen seluruh data pengurus, calon pengurus (Maba), sesi & rekap absensi, kas keuangan, berita, proker, galeri, sertifikat, merch, dan aspirasi.
- **Cloudinary (Free Tier — Opsional, Gratis 25 GB/bulan)** · Menyimpan foto upload profil, galeri, berita, dan merch di CDN cepat. *(Tanpa Cloudinary pun, upload foto < 1.2 MB tetap otomatis berfungsi lewat fallback serverless).*

---

## Yang Perlu Disiapkan (Semua Gratis)
1. **Akun GitHub** ([github.com](https://github.com)) — untuk menyimpan kode project ini.
2. **Akun Vercel** ([vercel.com](https://vercel.com)) — login menggunakan akun GitHub.
3. **Akun Upstash Redis** ([console.upstash.com](https://console.upstash.com)) — bisa juga dibuat langsung dari **Vercel Marketplace → Storage → Upstash Redis**.
4. *(Opsional tapi disarankan)* **Akun Cloudinary** ([cloudinary.com](https://cloudinary.com)) — agar upload foto galeri/berita hingga 5 MB tersimpan super cepat di CDN.

---

## Langkah Deploy ke Vercel (5 Menit)

### 1. Push Project ke GitHub
Pastikan folder project ini sudah di-push ke repository GitHub (boleh **Private** agar aman):
```bash
git init
git add .
git commit -m "Release website HMSI USB YPKP 2026-2027"
git branch -M main
git remote add origin https://github.com/<username>/hmsi-webdev.git
git push -u origin main
```
> **Catatan:** File `.env.local` dan `data/hmsi-db.json` jangan di-commit ke repo publik.

### 2. Buat Database Gratis di Upstash Redis
1. Buka [console.upstash.com](https://console.upstash.com) → klik **Create Database**.
2. Pilih nama `hmsi-db`, Region **Singapore (`ap-southeast-1`)**, Type **Regional**.
3. Di halaman detail database, salin 2 nilai ini:
   - `UPSTASH_REDIS_REST_URL`
   - `UPSTASH_REDIS_REST_TOKEN`

### 3. Import & Deploy di Vercel
1. Buka [vercel.com/new](https://vercel.com/new) → pilih repository `hmsi-webdev`.
2. Buka menu **Environment Variables**, lalu masukkan:
   - `HMSI_SESSION_SECRET` → isi dengan kode acak panjang (minimal 32 karakter). Bisa generate di terminal lewat:
     ```bash
     node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
     ```
   - `UPSTASH_REDIS_REST_URL` → tempel URL dari Upstash.
   - `UPSTASH_REDIS_REST_TOKEN` → tempel Token dari Upstash.
   - `NEXT_PUBLIC_SITE_URL` → isi URL Vercel kamu, misal `https://hmsi-usbypkp.vercel.app`.
   - *(Opsional)* `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`.
3. Klik **Deploy** dan tunggu ~1–2 menit sampai selesai!

### 4. Verifikasi Deployment
Buka URL ini di browser setelah deploy selesai:
```
https://<domain-kamu>/api/health
```
Pastikan respons JSON menampilkan:
```json
{
  "ok": true,
  "service": "hmsi-usb-ypkp-web",
  "storage": "upstash-redis"
}
```
Jika `"storage": "upstash-redis"`, berarti database cloud permanen sudah aktif 100%!

---

## Alternatif Hosting Gratis Lainnya: Render.com
Jika ingin memakai **Render** (sudah disiapkan file `render.yaml`):
1. Buka [dashboard.render.com](https://dashboard.render.com) → **New → Blueprint** → pilih repo GitHub.
2. Masukkan env `UPSTASH_REDIS_REST_URL` dan `UPSTASH_REDIS_REST_TOKEN`.
3. Karena Render Free tidur setelah 15 menit tidak ada pengunjung, pasang monitor gratis di [uptimerobot.com](https://uptimerobot.com) untuk ping `https://<domain-render>/api/health` setiap 10 menit.

---

## Checklist Keamanan Sebelum Disebar ke Mahasiswa
- [ ] Login sebagai **Superadmin**, lalu **ganti password default** (`superadmin123`) lewat tab **Profil Saya → Keamanan & Ganti Kata Sandi**.
- [ ] Minta seluruh Admin/Ketua Bidang mengganti password default (`admin123`) saat login pertama.
- [ ] Cek tab **Absensi & Scan** di HP untuk memastikan izin kamera QR berjalan lancar (otomatis aktif karena Vercel sudah menyediakan **HTTPS SSL gratis**!).
- [ ] Jika sudah punya domain sendiri (misal `hmsi.usbypkp.ac.id` atau `hmsi-usbypkp.or.id`), tinggal hubungkan gratis di **Vercel → Settings → Domains**.
