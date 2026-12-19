# PRODUCT REQUIREMENTS DOCUMENT (PRD)

## POTOMOTOPRO --- Company Profile Website & Lightweight CMS

**Versi:** 1.0\
**Tanggal:** 18 Desember 2026\
**Status:** Draft untuk Vibe Coding\
**Bahasa antarmuka:** Bahasa Indonesia untuk Admin; Bahasa Inggris untuk
Public Website (konten dapat diubah melalui CMS)\
**Platform:** Responsive Web Application

------------------------------------------------------------------------

## 1. Ringkasan Produk

POTOMOTOPRO adalah website company profile untuk perusahaan Photography
& Videography. Website harus menampilkan identitas perusahaan, layanan,
portofolio foto/video, klien, dan informasi kontak secara profesional.

Website dilengkapi CMS/admin panel sederhana agar administrator
non-teknis dapat mengelola foto dan konten tanpa mengubah kode. Fokus
utama CMS adalah pengelolaan foto: upload, preview, edit metadata, atur
kategori dan urutan, publish/unpublish, serta delete.

Produk dibuat sebagai **satu aplikasi Next.js (monolithic)**. Tidak
diperlukan pemisahan frontend/backend, microservices, atau infrastruktur
yang kompleks.

### Tujuan

1.  Menampilkan company profile POTOMOTOPRO secara profesional dan
    responsif.
2.  Memungkinkan admin mengelola foto dan konten website melalui
    dashboard.
3.  Mengoptimalkan foto agar website tetap cepat.
4.  Memudahkan deployment dan maintenance pada VPS Ubuntu.
5.  Menyediakan fondasi yang mudah dikembangkan tanpa over-engineering.

### Bukan Tujuan MVP

-   CRM, lead management, quotation, invoicing, atau project management.
-   Booking kalender atau pembayaran online.
-   Customer login/member area.
-   Multi-company atau multi-tenant.
-   Social media scheduler.
-   Video hosting/transcoding. Video dapat ditautkan ke YouTube/Vimeo
    atau URL eksternal.
-   Page builder drag-and-drop.
-   Multi-language management yang kompleks.

------------------------------------------------------------------------

## 2. Pengguna dan Hak Akses

### 2.1 Public Visitor

Pengunjung website yang dapat: - Melihat halaman company profile. -
Melihat layanan dan portofolio. - Membuka foto dalam lightbox. -
Menghubungi perusahaan melalui WhatsApp, email, telepon, atau tautan
sosial media.

### 2.2 Administrator

Pada MVP hanya ada satu jenis role: **ADMIN**. Admin dapat: - Login dan
logout. - Mengelola seluruh konten website. - Mengelola foto dan
kategori. - Mengelola layanan dan klien. - Mengubah informasi kontak dan
pengaturan website. - Mengelola akun admin (opsional jika hanya satu
akun awal).

Struktur autentikasi harus memungkinkan penambahan role di masa depan,
tetapi jangan membangun RBAC kompleks pada MVP.

------------------------------------------------------------------------

## 3. Sitemap dan Navigasi

### 3.1 Public Website

-   `/` --- Home
-   `/#about` atau `/about` --- About Us
-   `/#services` atau `/services` --- Services
-   `/#clients` atau `/clients` --- Our Clients
-   `/gallery` --- Gallery / Portfolio
-   `/gallery/[slug]` --- Detail kategori atau item portfolio (opsional
    sesuai implementasi)
-   `/#contact` atau `/contact` --- Contact Us

Navigasi desktop mengikuti referensi desain: Home, About Us, Service,
Our Client, Gallery, Contact Us, dan tombol CTA Contact Us.

### 3.2 Admin

-   `/admin/login`
-   `/admin` --- Dashboard
-   `/admin/gallery`
-   `/admin/gallery/new`
-   `/admin/gallery/[id]/edit`
-   `/admin/categories`
-   `/admin/services`
-   `/admin/clients`
-   `/admin/pages/home`
-   `/admin/pages/about`
-   `/admin/settings`
-   `/admin/profile` (opsional)

Semua route `/admin/*` selain login wajib dilindungi autentikasi.

------------------------------------------------------------------------

## 4. Kebutuhan Fungsional Public Website

### 4.1 Header dan Navigasi

-   Logo POTOMOTOPRO.
-   Menu navigasi sesuai sitemap.
-   Tombol CTA Contact Us.
-   Sticky header saat scroll (opsional).
-   Mobile navigation berupa hamburger menu.
-   Navigasi harus berfungsi pada desktop, tablet, dan smartphone.

### 4.2 Hero Section

Konten yang dapat diubah dari admin: - Eyebrow/kicker, contoh:
"Professional Photography & Videography". - Headline utama, mendukung
penekanan kata/warna. - Deskripsi singkat. - Teks dan URL tombol utama
(Our Services). - Teks dan URL tombol kedua (Watch Showreel). -
Background/hero image. - Status tampil/sembunyi. - Urutan slide jika
hero dibuat sebagai carousel.

MVP boleh menggunakan satu hero utama dengan satu background image;
jangan membuat carousel kompleks kecuali memang diperlukan.

### 4.3 About Us

-   Foto/visual perusahaan.
-   Judul dan deskripsi.
-   Highlight pengalaman, contoh "25 Years of Experience".
-   Tombol Read More dan URL.
-   Data Vision dan Mission.
-   Konten dapat diedit dari admin.

### 4.4 Core Values

Mendukung daftar nilai perusahaan dengan: - Icon. - Judul. - Deskripsi
singkat. - Urutan. - Status aktif/nonaktif.

Nilai awal sesuai referensi: Professional, Creative, Reliable,
Collaborative, High Quality. Data awal dapat disediakan sebagai seed.

### 4.5 Company Statistics

Konten statistik yang dapat diedit: - Label angka (misalnya 25 Years of
Experience). - Nilai angka. - Deskripsi. - Icon. - Urutan dan status
aktif.

Jangan mengunci angka statistik di source code.

### 4.6 Services

Setiap layanan memiliki: - Nama layanan. - Slug. - Deskripsi singkat. -
Deskripsi detail (opsional). - Foto cover. - Icon. - Status
publish/draft. - Urutan tampil. - CTA/URL (opsional).

Data awal: 1. Photography 2. Videography 3. Live Streaming 4. Aerial

Admin dapat create, read, update, delete, publish/unpublish, dan
mengatur urutan layanan.

### 4.7 Our Clients

Setiap klien memiliki: - Nama perusahaan. - Logo. - Website URL
(opsional). - Alt text. - Urutan. - Status aktif/nonaktif.

Logo klien ditampilkan sebagai baris/grid responsif. Jangan
mengasumsikan atau menggunakan logo perusahaan tanpa aset yang
disediakan; gunakan placeholder yang dapat diganti.

### 4.8 Gallery / Portfolio

Gallery adalah fitur utama.

Public: - Menampilkan foto yang berstatus published. - Filter
berdasarkan kategori. - Grid responsif. - Pagination atau load more
untuk koleksi besar. - Klik foto membuka lightbox. - Menampilkan
judul/caption jika tersedia. - Gambar menggunakan thumbnail pada grid
dan ukuran lebih besar pada lightbox. - Foto draft atau nonaktif tidak
boleh tampil di public website.

Admin: - Upload satu atau beberapa foto sekaligus. - Drag-and-drop
file. - Preview sebelum disimpan. - Progress/status upload. - Edit
judul, caption, alt text, kategori, tanggal proyek (opsional), featured
flag, status publish. - Ganti foto. - Hapus foto dengan konfirmasi. -
Bulk publish/unpublish dan bulk delete (bulk delete dapat ditunda ke
iterasi berikutnya). - Atur urutan foto melalui drag-and-drop atau
kontrol urutan. - Filter berdasarkan kategori/status dan pencarian
judul. - Tampilkan thumbnail dan detail ukuran file. - Validasi tipe dan
ukuran file. - Pesan error yang mudah dipahami.

### 4.9 Contact Section dan Footer

Data yang dapat dikelola admin: - Alamat. - Nomor telepon. - Nomor
WhatsApp. - Email. - Website URL. - Kota/area layanan. - Link Instagram,
Facebook, TikTok, YouTube, dan platform lain. - Copyright text. - Google
Maps URL/embed URL (opsional).

WhatsApp CTA harus menggunakan nomor dari pengaturan CMS dan membuka
link WhatsApp dengan format yang valid. Jangan hardcode nomor kontak di
banyak tempat.

------------------------------------------------------------------------

## 5. Kebutuhan Fungsional Admin CMS

### 5.1 Login

-   Login menggunakan email/username dan password.
-   Password disimpan dalam bentuk hash yang aman.
-   Session aman dengan cookie HttpOnly, Secure pada HTTPS, dan SameSite
    yang sesuai.
-   Logout mengakhiri session.
-   Halaman admin tidak dapat diakses tanpa autentikasi.
-   Sediakan mekanisme seed akun admin pertama melalui environment/CLI
    atau proses setup yang terdokumentasi.
-   Jangan menyediakan public sign-up.

### 5.2 Dashboard

Tampilkan ringkasan: - Total foto. - Foto published. - Foto draft. -
Jumlah kategori. - Jumlah layanan. - Jumlah klien. - Shortcut untuk
upload foto dan mengelola konten.

Tidak perlu grafik analitik kompleks.

### 5.3 Media/Gallery Manager

-   Grid thumbnail.
-   Search dan filter.
-   Multi-upload.
-   Edit metadata.
-   Ganti kategori.
-   Publish/unpublish.
-   Featured toggle.
-   Reorder.
-   Delete dengan konfirmasi.
-   Validasi file dan penanganan error.
-   Cegah nama file bentrok dengan nama unik.

### 5.4 Category Manager

Field: - Name. - Slug unik. - Description (opsional). - Cover image
(opsional). - Sort order. - Active status.

Jika kategori yang masih digunakan akan dihapus, minta admin memindahkan
foto ke kategori lain atau menegaskan tindakan yang aman. Jangan
menghapus foto secara otomatis.

### 5.5 Content Manager

CRUD untuk: - Services. - Clients. - Core Values. - Statistics. -
Homepage content. - About, Vision, Mission. - Contact dan social links.

### 5.6 Website Settings

-   Logo.
-   Favicon.
-   Site title.
-   Meta description default.
-   Default Open Graph image.
-   Contact information.
-   Social media links.
-   WhatsApp number dan default message.
-   Copyright text.

------------------------------------------------------------------------

## 6. Pengelolaan File Gambar

### 6.1 Kebijakan Upload

-   Format input: JPEG, PNG, WebP. AVIF dapat ditambahkan jika library
    dan browser mendukung.
-   Batas ukuran default: 10 MB per file, dapat diubah melalui
    environment/config.
-   Validasi MIME type dan ekstensi di server; jangan hanya mengandalkan
    validasi browser.
-   Buat nama file acak/unik; jangan menggunakan nama asli sebagai path.
-   Tolak file yang bukan gambar valid.
-   Batasi jumlah file per batch untuk mencegah beban server berlebihan.

### 6.2 Optimasi

-   Gunakan Sharp untuk resize dan konversi gambar.
-   Buat minimal dua varian:
    -   Thumbnail untuk grid.
    -   Main image untuk tampilan detail/lightbox.
-   Simpan output dalam WebP dengan kualitas yang seimbang.
-   Pertahankan rasio gambar; jangan memaksa crop kecuali admin memilih
    crop.
-   Simpan dimensi, ukuran file, mime type, dan path file pada database.
-   Gunakan Next.js Image untuk optimasi tampilan; jangan melakukan
    transformasi gambar berulang pada setiap page request.

### 6.3 Storage

Untuk deployment VPS single-server MVP: - Simpan file di persistent
directory di luar folder build/release, misalnya
`/var/www/potomotopro/shared/uploads`. - Simpan path relatif di
database. - Mount/tautkan folder upload ke lokasi public yang disajikan
Nginx atau aplikasi. - Pastikan file upload tidak hilang saat deployment
atau build ulang. - Backup folder upload dan database secara terpisah. -
Jangan menyimpan binary gambar langsung di MySQL. - Jangan menyimpan
upload di folder temporary atau folder yang akan dibersihkan saat
deployment.

Arsitektur storage harus dibungkus dalam service/helper agar di masa
depan dapat diganti ke S3-compatible object storage tanpa mengubah
seluruh fitur gallery.

### 6.4 Penghapusan

-   Saat foto dihapus, hapus record database dan file turunannya secara
    konsisten.
-   Tangani kegagalan penghapusan file agar tidak meninggalkan data yang
    tidak konsisten; log error dan sediakan cara rekonsiliasi.
-   Jika foto digunakan sebagai hero/cover/featured content, minta admin
    mengganti referensi sebelum penghapusan atau tampilkan peringatan.

------------------------------------------------------------------------

## 7. Desain UI/UX

### 7.1 Arah Visual

Ikuti referensi gambar yang diberikan: - Nuansa profesional, premium,
cinematic. - Dominan hitam/charcoal, putih, dan aksen merah. - Fotografi
menjadi fokus utama. - Typography tegas dan modern. - Section jelas
dengan whitespace yang cukup. - Hindari tampilan terlalu ramai. -
Gunakan foto berkualitas tinggi dan ukuran yang konsisten.

### 7.2 Public Website

-   Desktop: header horizontal dan hero lebar.
-   Tablet: layout menyesuaikan dengan grid lebih kecil.
-   Mobile: menu hamburger, konten satu kolom, CTA mudah ditekan.
-   Gunakan responsive image sizing.
-   Animasi ringan saja; hormati `prefers-reduced-motion`.
-   Jangan gunakan video background autoplay sebagai default.

### 7.3 Admin

-   Admin layout terpisah dari public website.
-   Sidebar sederhana.
-   Form dengan label dan helper text yang jelas.
-   Tabel/list mudah digunakan.
-   Gallery manager berbasis thumbnail grid.
-   Upload dengan drag-and-drop dan progress.
-   Konfirmasi untuk aksi destructive.
-   Feedback sukses/gagal yang jelas.
-   Mobile-friendly untuk pengelolaan sederhana.

------------------------------------------------------------------------

## 8. Teknologi dan Arsitektur

### 8.1 Stack

-   Next.js App Router, gunakan versi stabil terbaru yang kompatibel
    saat implementasi.
-   TypeScript.
-   Tailwind CSS.
-   MySQL 8+ atau MariaDB versi stabil yang kompatibel.
-   Drizzle ORM dan drizzle-kit.
-   Auth.js atau mekanisme session server-side yang terpelihara baik dan
    kompatibel dengan App Router.
-   Zod untuk validasi input.
-   Sharp untuk image processing.
-   React Hook Form hanya bila diperlukan untuk form kompleks; form
    sederhana dapat menggunakan Server Actions.
-   Lucide React untuk icon.
-   ESLint dan Prettier.

### 8.2 Pola Implementasi

-   Satu repository dan satu aplikasi Next.js.
-   Gunakan App Router.
-   Gunakan Server Components secara default.
-   Gunakan Client Components hanya untuk interaksi yang memang
    membutuhkan state browser, seperti drag-and-drop, preview, lightbox,
    dan reorder.
-   Gunakan Server Actions atau Route Handlers untuk operasi mutasi;
    pilih pola yang konsisten.
-   Pisahkan domain logic ke service layer agar tidak menumpuk di
    komponen UI.
-   Validasi semua input di server.
-   Terapkan authorization check pada setiap operasi admin, bukan hanya
    menyembunyikan menu.
-   Gunakan pagination pada daftar foto dan data admin.
-   Hindari over-fetching dan query N+1.
-   Jangan membuat API publik yang tidak dibutuhkan.

### 8.3 Struktur Folder yang Disarankan

``` text
src/
  app/
    (public)/
      page.tsx
      gallery/
      services/
      contact/
    admin/
      login/
      page.tsx
      gallery/
      categories/
      services/
      clients/
      pages/
      settings/
    api/
  components/
    public/
    admin/
    shared/
    ui/
  db/
    schema/
    index.ts
  lib/
    auth/
    validation/
    image/
    storage/
    utils/
  services/
    gallery.service.ts
    category.service.ts
    service.service.ts
    client.service.ts
    settings.service.ts
  types/
  styles/
drizzle/
public/
  images/
```

Sesuaikan struktur dengan versi Next.js yang digunakan. Jangan membuat
abstraksi berlebihan untuk aplikasi kecil.

### 8.4 Database Entities

Tabel minimum: 1. `users` 2. `gallery_categories` 3. `gallery_images` 4.
`services` 5. `clients` 6. `core_values` 7. `company_statistics` 8.
`pages` atau tabel konten terstruktur 9. `settings`

Kolom umum yang relevan: - `id` - `created_at` - `updated_at` -
`sort_order` - `is_active` atau `status`

`gallery_images` minimal: - `id` - `category_id` nullable - `title` -
`slug` atau identifier unik bila diperlukan - `caption` nullable -
`alt_text` - `original_path` - `thumbnail_path` - `optimized_path` -
`mime_type` - `file_size` - `width` - `height` - `is_featured` -
`status` (draft/published) - `sort_order` - `created_at` - `updated_at`

Gunakan foreign key dan index yang sesuai. Slug harus unik pada entitas
yang memerlukannya. Tentukan strategi delete/update foreign key secara
eksplisit.

------------------------------------------------------------------------

## 9. SEO dan Performa

### SEO

-   Metadata title dan description per halaman.
-   Open Graph title, description, dan image.
-   Canonical URL.
-   Sitemap XML.
-   Robots.txt.
-   Semantic HTML dan heading hierarchy.
-   Alt text untuk foto.
-   Slug URL yang mudah dibaca.
-   Structured data Organization/LocalBusiness jika informasi bisnis
    lengkap dan tervalidasi.
-   Konten utama harus dapat dirender server-side.

### Performa

-   Gunakan Next.js Image dan ukuran gambar yang sesuai.
-   Lazy-load foto di luar viewport.
-   Jangan mengirim gambar full-resolution untuk thumbnail.
-   Pagination atau load more pada gallery.
-   Hindari library UI besar yang tidak diperlukan.
-   Cache konten public yang aman untuk dicache; invalidasi cache
    setelah admin mengubah konten.
-   Optimalkan font dan batasi jumlah variasi font.
-   Target awal Core Web Vitals yang baik; ukur dengan Lighthouse
    setelah deployment.

------------------------------------------------------------------------

## 10. Keamanan

-   Hash password menggunakan algoritma modern yang sesuai.
-   Tidak ada public registration.
-   Lindungi semua route dan server mutation admin.
-   Validasi dan sanitasi input.
-   Validasi file upload dari sisi server.
-   Batasi ukuran dan jumlah upload.
-   Gunakan CSRF protection sesuai mekanisme autentikasi/action yang
    dipilih.
-   Rate limit login dan endpoint upload.
-   Cookie session HttpOnly, Secure (production), dan SameSite.
-   Simpan secret di environment variables, bukan repository.
-   Gunakan least-privilege database user.
-   Jangan expose stack trace atau secret di production.
-   Batasi akses file upload; jangan izinkan file executable.
-   Tambahkan security headers melalui Next.js/Nginx.
-   Log aktivitas penting admin secara minimal, terutama login gagal dan
    operasi delete.

------------------------------------------------------------------------

## 11. Deployment dan Operasional

### Target deployment

VPS Ubuntu 24.04 LTS dengan: - Node.js LTS yang kompatibel dengan versi
Next.js terpilih. - Nginx sebagai reverse proxy. - PM2 atau systemd
untuk process management; pilih salah satu. - MySQL/MariaDB. - HTTPS
menggunakan Let's Encrypt. - Persistent upload directory di luar
release/build directory.

### Environment Variables

Contoh nama variabel:

``` env
NODE_ENV=production
APP_URL=https://domain-website
DATABASE_URL=mysql://USER:PASSWORD@HOST:3306/DATABASE
AUTH_SECRET=replace-with-strong-random-secret
UPLOAD_DIR=/var/www/potomotopro/shared/uploads
MAX_UPLOAD_SIZE_MB=10
```

Sesuaikan variabel autentikasi dengan library yang benar-benar dipilih.
Jangan commit `.env`.

### Deployment checklist

1.  Siapkan server dan user deployment non-root.
2.  Install Node.js LTS dan Nginx.
3.  Buat database dan user database khusus aplikasi.
4.  Konfigurasi environment variables.
5.  Install dependencies dan jalankan build.
6.  Jalankan migration.
7.  Buat direktori upload persistent dan permission yang tepat.
8.  Jalankan aplikasi menggunakan PM2 atau systemd.
9.  Konfigurasi Nginx reverse proxy.
10. Aktifkan HTTPS.
11. Buat admin pertama melalui seed/CLI yang aman.
12. Uji upload, edit, delete, dan akses public.
13. Siapkan backup database dan uploads.
14. Dokumentasikan prosedur restore.

Jangan mengasumsikan shared hosting mendukung Next.js. Target deployment
PRD ini adalah VPS dengan Node.js.

------------------------------------------------------------------------

## 12. Acceptance Criteria

MVP dinyatakan selesai jika:

### Public

-   [ ] Semua section utama tampil sesuai referensi desain.
-   [ ] Navigasi berfungsi di desktop dan mobile.
-   [ ] Layout responsif pada smartphone, tablet, dan desktop.
-   [ ] Konten homepage berasal dari database/CMS, bukan hardcode
    permanen.
-   [ ] Hanya konten published/active yang tampil.
-   [ ] Gallery dapat difilter berdasarkan kategori.
-   [ ] Foto dapat dibuka di lightbox.
-   [ ] WhatsApp, email, telepon, dan social links berfungsi.
-   [ ] Metadata SEO dasar tersedia.

### Admin

-   [ ] Admin dapat login dan logout.
-   [ ] Route admin terlindungi.
-   [ ] Admin dapat upload single dan multiple images.
-   [ ] Admin dapat melihat preview sebelum upload.
-   [ ] File invalid dan file terlalu besar ditolak.
-   [ ] Gambar dioptimasi dan thumbnail dibuat.
-   [ ] Admin dapat edit metadata dan kategori.
-   [ ] Admin dapat publish/unpublish.
-   [ ] Admin dapat mengatur urutan.
-   [ ] Admin dapat menghapus foto dengan konfirmasi.
-   [ ] Admin dapat CRUD kategori, services, dan clients.
-   [ ] Admin dapat mengubah konten homepage dan contact settings.
-   [ ] Perubahan konten tampil pada public website tanpa perlu rebuild
    manual.

### Operations & Security

-   [ ] Build production berhasil.
-   [ ] Migration dapat dijalankan pada database target.
-   [ ] Upload tetap tersedia setelah restart dan redeploy.
-   [ ] Secret tidak masuk ke repository.
-   [ ] Backup dan restore diuji.
-   [ ] Tidak ada error kritis pada log saat alur utama diuji.

------------------------------------------------------------------------

## 13. Tahapan Pengembangan

### Phase 1 --- Foundation

-   Inisialisasi Next.js, TypeScript, Tailwind.
-   Konfigurasi database dan Drizzle.
-   Setup struktur project.
-   Setup autentikasi admin.
-   Setup layout public dan admin.
-   Migration dan seed data awal.

**Definition of Done:** aplikasi berjalan lokal, admin login, database
terhubung.

### Phase 2 --- Public Website

-   Implementasi header dan hero.
-   About, Vision/Mission, Core Values.
-   Statistics.
-   Services.
-   Clients.
-   Contact dan footer.
-   Responsive behavior dan SEO dasar.

**Definition of Done:** public website dapat menampilkan konten seed
secara responsif.

### Phase 3 --- CMS Content

-   Dashboard.
-   CRUD services dan clients.
-   CRUD kategori.
-   Homepage content editor.
-   Website settings.

**Definition of Done:** konten utama dapat dikelola melalui admin.

### Phase 4 --- Gallery & Image Pipeline

-   Multi-upload.
-   Preview dan validasi.
-   Sharp processing.
-   Thumbnail dan optimized image.
-   Edit metadata.
-   Category filter.
-   Publish/unpublish.
-   Reorder.
-   Delete dan cleanup file.
-   Public gallery dan lightbox.

**Definition of Done:** admin dapat mengelola siklus hidup foto dan
public gallery menampilkan hasilnya.

### Phase 5 --- Hardening & Deployment

-   Security review.
-   Error handling.
-   Performance optimization.
-   SEO final.
-   Nginx dan process manager.
-   HTTPS.
-   Backup/restore test.
-   UAT dan dokumentasi.

**Definition of Done:** aplikasi siap production di VPS.

------------------------------------------------------------------------

## 14. Testing Plan

Minimal pengujian: - Unit test untuk validasi dan service logic
penting. - Integration test untuk operasi database dan upload. - E2E
test untuk login admin, upload foto, edit metadata, publish, dan
delete. - Responsive QA pada viewport mobile, tablet, desktop. - Uji
file upload: valid, invalid MIME, ukuran berlebih, file rusak, nama file
duplikat. - Uji permission: pengunjung tidak dapat mengakses
admin/mutation. - Uji persistensi file setelah restart/redeploy. - Uji
backup dan restore database serta file.

------------------------------------------------------------------------

## 15. Instruksi untuk Claude Code

Gunakan PRD ini sebagai sumber kebutuhan utama. Kerjakan bertahap,
jangan langsung menghasilkan seluruh aplikasi dalam satu langkah.

### Aturan kerja

1.  Baca seluruh PRD sebelum coding.
2.  Mulai dengan audit kebutuhan dan usulkan struktur project serta
    database schema.
3.  Buat `IMPLEMENTATION_PLAN.md` dan checklist phase.
4.  Implementasikan satu phase pada satu waktu.
5.  Sebelum menambah dependency, jelaskan alasan dan pastikan memang
    diperlukan.
6.  Gunakan versi package stabil dan kompatibel pada saat implementasi;
    jangan mengarang versi.
7.  Jangan menambahkan fitur di luar scope tanpa persetujuan.
8.  Jangan membuat microservices, Docker wajib, Redis, atau CMS
    eksternal.
9.  Terapkan validasi server-side dan authorization pada setiap mutasi.
10. Jangan pernah menghapus file upload secara diam-diam ketika
    deployment.
11. Buat migration dan seed yang aman serta dapat diulang sesuai
    kebutuhan.
12. Setelah setiap phase, jalankan lint, typecheck, test, dan build yang
    relevan.
13. Perbaiki error sebelum lanjut ke phase berikutnya.
14. Update dokumentasi setup, environment, deployment, backup, dan
    restore.
15. Jangan mengklaim fitur selesai jika belum diuji.

### Urutan awal yang harus dilakukan

**Step 1:** Analisis PRD dan identifikasi keputusan teknis yang masih
perlu dipastikan. Jangan langsung coding.

**Step 2:** Ajukan ringkasan arsitektur final, ERD/database schema,
struktur folder, daftar dependency, dan rencana phase.

**Step 3:** Setelah disetujui, mulai Phase 1.

### Output dokumentasi repository

-   `README.md`
-   `PRD.md` (salinan dokumen ini)
-   `IMPLEMENTATION_PLAN.md`
-   `.env.example`
-   dokumentasi deployment
-   dokumentasi backup/restore
-   migration dan seed
-   test suite

------------------------------------------------------------------------

## 16. Asumsi dan Keputusan Default

Agar pengembangan tidak terhambat, gunakan default berikut kecuali
pemilik produk mengubahnya: - Satu website dan satu perusahaan. - Satu
role admin pada MVP. - Bahasa public website mengikuti konten yang
diinput; konten awal menggunakan Bahasa Inggris sesuai referensi
visual. - Admin panel menggunakan Bahasa Indonesia. - VPS Ubuntu 24.04,
Nginx, Node.js LTS, MySQL/MariaDB. - Foto disimpan pada persistent local
storage di VPS untuk MVP. - Maksimum file upload awal 10 MB per foto. -
Format output gambar utama WebP. - Tidak ada video upload/hosting pada
MVP; showreel menggunakan URL eksternal. - Tidak ada public
registration. - Tidak ada page builder. - Konten dan foto dikelola dari
CMS, bukan hardcode. - Semua credential dan secret dikelola melalui
environment variables.

**Catatan keputusan:** Sebelum implementasi production, verifikasi
kompatibilitas versi Next.js, Node.js, Auth.js, Drizzle ORM, MySQL
driver, dan Sharp berdasarkan dokumentasi resmi terbaru.
