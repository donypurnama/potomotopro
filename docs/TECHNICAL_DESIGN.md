# POTOMOTOPRO — Rancangan Teknis (Draft untuk Persetujuan)

Status: **disetujui**. Penyimpangan saat implementasi Phase 1 dicatat di bagian "Catatan implementasi" paling bawah.
Sumber: `POTOMOTOPRO-PRD-NextJS.md` dan `reference/potomotopro-landing-page.html`.

---

## 1. Analisis Kebutuhan dan Scope

### 1.1 Ringkasan

Satu aplikasi Next.js (monolith) berisi:

- **Public website** (Inggris): Home (Hero, About, Vision/Mission, Core Values, Statistics, Services, Clients, CTA), Gallery + lightbox, Contact/Footer.
- **Admin CMS** (Indonesia): login, dashboard, gallery manager, kategori, services, clients, konten home/about, settings.
- **Image pipeline**: upload → validasi server → Sharp → WebP (thumbnail + optimized) → disk persisten di VPS.

### 1.2 In scope (MVP)

| Area | Isi |
|---|---|
| Public | Semua section referensi desain, gallery dengan filter kategori + load more + lightbox, SEO dasar (metadata, OG, sitemap, robots, JSON-LD) |
| Admin | Auth 1 role, CRUD kategori/services/clients/core values/statistics, editor Home & About, settings, gallery manager lengkap |
| Ops | Migration + seed repeatable, deployment VPS Ubuntu (Nginx + systemd + Let's Encrypt), backup/restore |

### 1.3 Out of scope (sesuai PRD)

CRM/booking/pembayaran, member area, multi-tenant, page builder, video hosting (showreel = URL eksternal), i18n kompleks, RBAC kompleks, Redis, Docker wajib, microservices.

### 1.4 Hasil analisis referensi desain

Yang dipakai dari referensi HTML:

- Palet: merah `#ed1c2e`, hitam `#090a0d` / `#111216`, abu `#f4f4f6`, putih. Font **Montserrat** (400–900), judul italic uppercase berat, "slash" merah miring sebagai motif.
- Urutan section: Header → Hero → About + Vision/Mission → Core Values (5 kolom) → Stats (bg foto gelap) → Services (4 kartu) → Clients → CTA → Footer.
- Breakpoint referensi: 900px, 680px, 390px.

Yang **harus diperbaiki** saat dikonversi (bukan disalin mentah):

1. Ukuran font referensi terlalu kecil (7–11px untuk teks isi). Dinaikkan ke minimum ~14px body / 12px label agar terbaca dan lolos aksesibilitas.
2. Ikon berupa karakter Unicode (◎ ⚑ ♧ …) → diganti ikon **Lucide**, dipilih per item dari CMS (disimpan sebagai nama ikon).
3. Gambar hero/about/service di-hotlink dari Unsplash → semua gambar berasal dari CMS (tabel `media`); seed memakai placeholder lokal.
4. Logo klien di referensi hanya teks + glyph → perlu aset logo asli; sampai tersedia, tampil placeholder nama teks.
5. Menu "Gallery" di referensi hanya anchor ke grid service → menjadi halaman `/gallery` sungguhan.
6. Hero titik-titik (`.dots`) hanya dekorasi; MVP = **satu hero** tanpa carousel (sesuai PRD), dots tidak dibuat.
7. Link WhatsApp, email, telepon, alamat di-hardcode di HTML → semua dari `settings`.

### 1.5 Keputusan yang perlu Anda konfirmasi

Ini keputusan yang saya usulkan; saya anggap disetujui jika tidak ada keberatan.

| # | Keputusan | Usulan saya | Alasan |
|---|---|---|---|
| D1 | Autentikasi | **Session buatan sendiri** (cookie opaque + tabel `sessions` + hash password Argon2), *tanpa* Auth.js | Auth.js v5 masih beta di npm (`5.0.0-beta.32`); v4 stabil tapi dirancang untuk Pages Router. Untuk 1 role + login email/password, implementasi sendiri ±150 baris, lebih sedikit dependency, mudah diaudit. |
| D2 | Process manager | **systemd** | Sudah ada di Ubuntu, tanpa dependency Node tambahan (PM2). |
| D3 | Database | **MySQL 8** (MariaDB kompatibel, hindari fitur khusus) | Sesuai PRD. |
| D4 | Tabel `media` terpisah | gallery_images, services, clients, dll. merujuk ke `media_id` | PRD meletakkan kolom path langsung di `gallery_images`. Karena hero, cover service, logo klien, logo situs, OG image juga butuh pipeline gambar yang sama, satu tabel `media` menghindari duplikasi kolom/logika dan memberi FK `RESTRICT` otomatis ("foto sedang dipakai"). Kolom yang diminta PRD tetap ada, hanya pindah tabel. |
| D5 | Simpan file original? | **Ya**, disimpan privat (tidak disajikan publik), bisa dimatikan lewat env | PRD punya kolom `original_path`. Berguna untuk re-generate varian. Konsekuensi: disk lebih besar (≤10 MB/foto). |
| D6 | Next Image | Varian sudah dibuat Sharp saat upload, jadi tampilan memakai `next/image` dengan **`unoptimized`** + `width/height/sizes` dari DB | Agar tidak ada transformasi ganda per request (PRD 6.2). Lazy-load, CLS aman, tanpa beban CPU runtime. |
| D7 | Reorder | Tombol naik/turun + drag-and-drop **HTML5 native** (tanpa library) | Menghindari `@dnd-kit` (3 paket). Bisa ditambah nanti jika UX kurang. |
| D8 | Lightbox | Komponen sendiri berbasis `<dialog>` (≈100 baris) | Menghindari library tambahan. |
| D9 | Upload | **Route Handler** `POST /api/admin/upload`, 1 file per request, client mengirim paralel maks 2 via XHR | Server Actions tidak memberi progress per file dan punya batas body default. |
| D10 | Rate limit | Berbasis tabel `audit_logs` (hitung `login_failed` per IP/jam) + limit upload per user; **tanpa Redis** | Cukup untuk 1 instance di 1 VPS. |
| D11 | Konten Home/About | Tabel `pages` dengan kolom JSON per `key` (`home`, `about`), divalidasi Zod per key | Sesuai PRD ("pages atau tabel konten terstruktur"); tanpa page builder. |

### 1.6 Pertanyaan terbuka (butuh jawaban Anda, tidak memblokir Phase 1)

1. **Klien**: referensi menampilkan Pertamina, PLN, Telkom, Kemenkes, Bank Indonesia, Mandiri. Apakah itu klien nyata? PRD melarang memakai logo tanpa aset resmi. Usulan: seed klien tersebut sebagai **nonaktif** + placeholder, aktifkan setelah Anda punya logo dan izin.
2. **Kontak**: email `hello@potomotopro.co.id`, telepon `0811 811 28000`, web `www.potomotopro.co.id`, kota Jakarta — apakah benar untuk data seed awal?
3. **Domain produksi** dan **aset logo** (SVG/PNG) POTOMOTOPRO.
4. **URL showreel** (YouTube/Vimeo) untuk tombol "Watch Showreel".
5. **Repository git**: folder ini berada di dalam repo git induk di `~/Sites` yang berisi banyak file lain (status git menunjukkan ratusan file staged dari project lain). Saya sarankan menjalankan `git init` **di dalam** `potomotopro-web` agar riwayat project ini bersih. Saya tidak akan melakukannya tanpa izin Anda.
6. File PRD bernama `POTOMOTOPRO-PRD-NextJS.md`; PRD sendiri meminta salinan `PRD.md` di repo. Saya akan menyalinnya pada Phase 1 jika Anda setuju.

---

## 2. Arsitektur Teknis

```
Browser ──HTTPS──► Nginx ─┬─► /uploads/*  → file statis dari UPLOAD_DIR (cache panjang, tanpa Node)
                          └─► /*          → Next.js (systemd, 127.0.0.1:3000)
                                              │
                          ┌───────────────────┴───────────────────┐
                          │ Server Components (render public)     │
                          │ Server Actions (mutasi form admin)    │
                          │ Route Handler: /api/admin/upload      │
                          └───────┬──────────────┬────────────────┘
                                  │              │
                           services/*        lib/storage + lib/image (Sharp)
                                  │              │
                           Drizzle ORM        UPLOAD_DIR (disk persisten)
                                  │
                              MySQL 8
```

### 2.1 Prinsip

- **Server Components default**; Client Component hanya untuk: menu mobile, lightbox, filter/load-more gallery, dropzone upload, reorder, dialog konfirmasi.
- **Layering sederhana**: `app/` (route, UI) → `services/` (logika domain + query Drizzle) → `db/`. Komponen UI tidak menulis query.
- **Mutasi** = Server Actions (form biasa) + satu Route Handler (upload). Setiap action/handler memanggil `requireAdmin()` lalu validasi Zod **di server**.
- **Authorization dua lapis**: `proxy.ts` (redirect cepat bila tidak ada cookie) + `requireAdmin()` di setiap page/action admin (lapis yang sebenarnya menjamin keamanan; proxy saja tidak cukup).
- **Storage abstraksi**: `lib/storage` mengekspos `put/remove/urlFor`; implementasi `local-disk`. Ganti ke S3 nanti cukup mengganti implementasi.
- **Cache**: halaman public di-cache; setiap mutasi admin memanggil revalidation berbasis tag (`revalidateTag`/`revalidatePath`) sehingga perubahan tampil tanpa rebuild. API persisnya (Next 16) akan diverifikasi ke dokumentasi resmi di Phase 2.
- **Tanpa API publik**: data public dibaca langsung oleh Server Components. Satu-satunya endpoint JSON publik: `GET /api/gallery?cursor=&category=` untuk "load more" (read-only, hanya foto published).

### 2.2 Autentikasi & keamanan (ringkas)

- Password: **Argon2id** (`@node-rs/argon2`, prebuilt binary, tanpa kompilasi native di VPS).
- Session: token acak 32 byte → cookie `HttpOnly; Secure (prod); SameSite=Lax; Path=/`; DB hanya menyimpan **SHA-256 dari token**. Expiry tetap 7 hari (tanpa sliding: cookie tidak bisa diperbarui dari Server Component), logout menghapus baris.
- CSRF: Server Actions memeriksa Origin bawaan Next + SameSite cookie; Route Handler upload memeriksa header `Origin` secara eksplisit.
- Upload: cek ukuran, jumlah/batch, **magic bytes** (bukan hanya MIME/ekstensi), dekode Sharp (file rusak ditolak), strip EXIF (`rotate()` lalu buang metadata), nama file acak (`nanoid`/`crypto.randomUUID`), tidak pernah memakai nama asli untuk path.
- Header keamanan (CSP, X-Content-Type-Options, Referrer-Policy, X-Frame-Options, HSTS di Nginx) lewat `next.config` + Nginx.
- DB user least-privilege (SELECT/INSERT/UPDATE/DELETE pada skema app; migration dijalankan user terpisah/sementara).
- Audit minimal: `login_success`, `login_failed`, `media_delete`, `settings_update`.

### 2.3 Image pipeline

Input JPEG/PNG/WebP ≤ 10 MB (env `MAX_UPLOAD_SIZE_MB`), maks 10 file/batch (env).

| Varian | Ukuran | Format | Kegunaan |
|---|---|---|---|
| `original` | apa adanya | asli | arsip privat (opsional, D5) |
| `thumb` | sisi panjang 480 px | WebP q≈75 | grid gallery, kartu |
| `optimized` | sisi panjang 1920 px | WebP q≈82 | lightbox, hero, detail |

Rasio dipertahankan (tanpa crop). Penyimpanan: `UPLOAD_DIR/{yyyy}/{mm}/{uuid}-{variant}.webp`; DB menyimpan path **relatif**. Alur hapus: transaksi DB dulu (cek FK), baru hapus file; kegagalan hapus file dicatat ke log + script rekonsiliasi `scripts/reconcile-uploads.ts` (laporkan file yatim / record tanpa file).

### 2.4 Rute

Public: `/`, `/gallery`, `/gallery/[slug]` (kategori), `/sitemap.xml`, `/robots.txt`. Section About/Services/Clients/Contact **berada di Home** dengan anchor (`/#about`, dst.) — sesuai referensi satu halaman; PRD mengizinkan salah satunya. Kontak tidak perlu halaman terpisah di MVP.

Admin (Indonesia): `/admin/login`, `/admin`, `/admin/gallery[/new|/[id]/edit]`, `/admin/categories`, `/admin/services`, `/admin/clients`, `/admin/values`, `/admin/stats`, `/admin/pages/home`, `/admin/pages/about`, `/admin/settings`. (`/admin/values` dan `/admin/stats` ditambahkan karena PRD 5.5 mewajibkan CRUD Core Values & Statistics tetapi tidak membuat rutenya.) `/admin/profile` (ganti password) ditunda ke Phase 5 sebagai opsional.

---

## 3. Database dan ERD

MySQL 8, `utf8mb4`, InnoDB. Semua tabel punya `id` (BIGINT UNSIGNED auto-increment) dan `created_at`/`updated_at`, kecuali dinyatakan lain.

### 3.1 ERD

```mermaid
erDiagram
    users ||--o{ sessions : "has"
    users ||--o{ audit_logs : "performs"
    media ||--o| gallery_images : "file of"
    gallery_categories ||--o{ gallery_images : "groups"
    media ||--o{ gallery_categories : "cover"
    media ||--o{ services : "cover"
    media ||--o{ clients : "logo"

    users {
      bigint id PK
      varchar email UK
      varchar name
      varchar password_hash
      enum role "ADMIN"
      bool is_active
      datetime last_login_at
    }
    sessions {
      char64 id PK "sha256(token)"
      bigint user_id FK
      datetime expires_at
      varchar ip
      varchar user_agent
    }
    audit_logs {
      bigint id PK
      bigint user_id FK "nullable"
      varchar action
      varchar entity
      varchar entity_id
      json meta
      varchar ip
      datetime created_at
    }
    media {
      bigint id PK
      varchar original_path "nullable"
      varchar thumbnail_path
      varchar optimized_path
      varchar mime_type "dari file asli"
      int file_size "bytes, file asli"
      int width
      int height
      varchar original_name "tampilan saja"
    }
    gallery_categories {
      bigint id PK
      varchar name
      varchar slug UK
      text description
      bigint cover_media_id FK "nullable"
      int sort_order
      bool is_active
    }
    gallery_images {
      bigint id PK
      bigint media_id FK "unique"
      bigint category_id FK "nullable"
      varchar title
      text caption
      varchar alt_text
      date project_date
      bool is_featured
      enum status "draft|published"
      int sort_order
      datetime published_at
    }
    services {
      bigint id PK
      varchar name
      varchar slug UK
      varchar short_description
      text description
      bigint cover_media_id FK "nullable"
      varchar icon "nama ikon Lucide"
      varchar cta_label
      varchar cta_url
      enum status "draft|published"
      int sort_order
    }
    clients {
      bigint id PK
      varchar name
      bigint logo_media_id FK "nullable"
      varchar website_url
      varchar alt_text
      int sort_order
      bool is_active
    }
    core_values {
      bigint id PK
      varchar title
      varchar description
      varchar icon
      int sort_order
      bool is_active
    }
    company_statistics {
      bigint id PK
      varchar value "teks: 25, Hundreds"
      varchar label
      varchar description
      varchar icon
      int sort_order
      bool is_active
    }
    pages {
      bigint id PK
      varchar page_key UK "home | about"
      json content
    }
    settings {
      varchar setting_key PK
      json value
      datetime updated_at
    }
```

`pages` dan `settings` tidak memakai FK (rujukan `media_id` di dalam JSON divalidasi di service dan dicek saat hapus media — lihat 3.3).

### 3.2 Strategi FK dan index

| Relasi | ON DELETE | Catatan |
|---|---|---|
| `sessions.user_id → users` | CASCADE | hapus user = hapus sesinya |
| `audit_logs.user_id → users` | SET NULL | log tetap ada |
| `gallery_images.media_id → media` | RESTRICT (UNIQUE) | hapus foto = hapus `gallery_images` dulu, lalu `media`, dalam 1 transaksi |
| `gallery_images.category_id → categories` | RESTRICT | kategori terpakai tidak bisa dihapus; UI menawarkan "pindahkan foto ke kategori lain" (PRD 5.4). Tidak ada penghapusan foto otomatis |
| `*_cover/logo_media_id → media` | RESTRICT | media yang masih dipakai ditolak dengan pesan jelas (PRD 6.4) |
| Semua FK | ON UPDATE CASCADE | |

Index: `gallery_images (status, category_id, sort_order)`, `gallery_images (is_featured)`, `gallery_categories.slug` UK, `services.slug` UK, `users.email` UK, `sessions (expires_at)`, `audit_logs (action, ip, created_at)` (rate limit), `(sort_order)` pada tabel konten kecil.

### 3.3 Pengecekan "media sedang dipakai"

FK `RESTRICT` menutup semua tabel relasional. Untuk rujukan dalam JSON (`pages.home` hero image, `pages.about` foto, `settings` logo/favicon/OG) service `media.service.ts#isInUse(id)` memeriksa kunci-kunci tersebut secara eksplisit (daftar kecil, tidak scan seluruh JSON). Jika dipakai → hapus ditolak dengan pesan "Foto dipakai sebagai Hero/Logo…".

### 3.4 Bentuk JSON

- `pages.home`: `{ eyebrow, headline: [{text, accent}], description, primaryCta:{label,url}, secondaryCta:{label,url}, heroMediaId, isVisible }`
- `pages.about`: `{ title, body, highlightYears, readMoreLabel, readMoreUrl, photoMediaId, vision:{title,text}, mission:{title,text} }`
- `settings` kunci: `site` (title, tagline, logoMediaId, faviconMediaId, ogMediaId, metaDescription), `contact` (address, phone, email, websiteUrl, city, mapsUrl), `whatsapp` (number, defaultMessage), `social` (instagram, facebook, tiktok, youtube, …), `footer` (copyright).
- Semua bentuk dijamin oleh skema Zod di `lib/validation/` (satu sumber kebenaran untuk form admin dan pembacaan DB).

### 3.5 Seed (repeatable/idempotent)

`npm run db:seed` memakai upsert: admin pertama dari env (`SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, tidak pernah di-commit), 4 services, 5 core values, 3 statistik, `pages.home/about`, `settings` awal, 1–2 kategori contoh, klien placeholder (nonaktif, lihat pertanyaan #1). Menjalankan ulang tidak menimpa konten yang sudah diedit admin (insert-if-missing).

---

## 4. Struktur Folder

Berdasarkan PRD 8.3, dipangkas agar tidak over-engineered.

```
potomotopro-web/
├─ docs/
│  ├─ TECHNICAL_DESIGN.md        (dokumen ini)
│  ├─ DEPLOYMENT.md              (Phase 5)
│  └─ BACKUP_RESTORE.md          (Phase 5)
├─ drizzle/                      migration SQL hasil drizzle-kit (di-commit)
├─ deploy/                       contoh nginx.conf, potomotopro.service, backup.sh
├─ scripts/
│  ├─ seed.ts                    seed idempotent
│  ├─ create-admin.ts            buat/reset admin via CLI
│  └─ reconcile-uploads.ts       cek file yatim vs DB
├─ public/
│  └─ images/                    placeholder & aset statis (bukan upload)
├─ src/
│  ├─ proxy.ts                   redirect cepat /admin/* tanpa cookie (bukan batas keamanan utama)
│  ├─ app/
│  │  ├─ (public)/
│  │  │  ├─ layout.tsx           header + footer
│  │  │  ├─ page.tsx             Home (semua section)
│  │  │  └─ gallery/
│  │  │     ├─ page.tsx
│  │  │     └─ [slug]/page.tsx
│  │  ├─ admin/
│  │  │  ├─ login/page.tsx
│  │  │  └─ (panel)/             grup berlayout sidebar + guard requireAdmin()
│  │  │     ├─ layout.tsx
│  │  │     ├─ page.tsx          dashboard
│  │  │     ├─ gallery/ {page, new/, [id]/edit/}
│  │  │     ├─ categories/ services/ clients/ values/ stats/
│  │  │     ├─ pages/{home,about}/
│  │  │     └─ settings/
│  │  ├─ api/
│  │  │  ├─ admin/upload/route.ts   upload 1 file (auth + Origin check)
│  │  │  └─ gallery/route.ts        load-more publik (read-only)
│  │  ├─ uploads/[...path]/route.ts  hanya dev: sajukan UPLOAD_DIR (prod = Nginx)
│  │  ├─ sitemap.ts  robots.ts  layout.tsx  globals.css  not-found.tsx  error.tsx
│  ├─ components/
│  │  ├─ public/                 Header, Hero, About, CoreValues, Stats, Services, Clients, Cta, Footer, GalleryGrid, Lightbox
│  │  ├─ admin/                  Sidebar, DataTable, UploadDropzone, SortableList, ConfirmDialog, MediaPicker, FormField
│  │  └─ ui/                     Button, Input, Textarea, Select, Switch, Dialog, SlashHeading (primitif kecil)
│  ├─ db/
│  │  ├─ schema/                 satu file per tabel + index.ts
│  │  ├─ index.ts                koneksi mysql2 pool + drizzle
│  │  └─ migrate.ts
│  ├─ services/                  logika domain + query
│  │  ├─ auth.service.ts  media.service.ts  gallery.service.ts  category.service.ts
│  │  ├─ service.service.ts  client.service.ts  content.service.ts (values/stats/pages)
│  │  ├─ settings.service.ts  dashboard.service.ts  audit.service.ts
│  ├─ lib/
│  │  ├─ auth/                   session.ts, password.ts, require-admin.ts, rate-limit.ts
│  │  ├─ validation/             skema Zod (form, upload, pages JSON, settings)
│  │  ├─ image/                  process.ts (Sharp), sniff.ts (magic bytes)
│  │  ├─ storage/                index.ts (interface), local.ts
│  │  ├─ env.ts                  validasi env dengan Zod (gagal cepat saat start)
│  │  ├─ icons.ts                whitelist ikon Lucide yang boleh dipilih admin
│  │  └─ utils.ts                slugify, format size, cn()
│  └─ types/
├─ tests/
│  ├─ unit/                      validasi, image, auth, services
│  ├─ integration/               DB (MySQL test) + pipeline upload
│  └─ e2e/                       Playwright: login, upload, edit, publish, delete
├─ .env.example
├─ drizzle.config.ts
├─ next.config.ts
├─ eslint.config.mjs  .prettierrc
├─ package.json  tsconfig.json
├─ README.md  IMPLEMENTATION_PLAN.md  PRD.md
```

Perubahan dari PRD: `contact/` dan `services/` public tidak dibuat sebagai halaman (anchor di Home); tambah `admin/values`, `admin/stats`, `proxy.ts`, `scripts/`, `deploy/`, `tests/`; `styles/` diganti `globals.css` (Tailwind 4 berbasis CSS).

---

## 5. Dependency

Versi di bawah adalah rilis stabil terbaru di npm saat dokumen ini ditulis (dicek langsung dengan `npm view`, bukan perkiraan). Phase 1 akan memakai `npm install` tanpa menebak versi, lalu memverifikasi ke dokumentasi resmi (catatan keputusan PRD).

### 5.1 Runtime

| Paket | Versi saat ini | Alasan | Alternatif yang ditolak |
|---|---|---|---|
| `next` | 16.5.3 | Framework (butuh Node ≥ 20.9) | — |
| `react`, `react-dom` | 19.3.1 | Wajib bagi Next | — |
| `drizzle-orm` | 0.45.4 | ORM tipis, type-safe, SQL-dekat (PRD) | Prisma (lebih berat) |
| `mysql2` | 3.27.0 | Driver MySQL untuk Drizzle | — |
| `zod` | 4.6.7 | Validasi server + env + JSON konten | — |
| `sharp` | 0.35.6 | Resize/konversi WebP (PRD) | — |
| `@node-rs/argon2` | 2.2.2 | Hash password Argon2id, binary prebuilt | `argon2` (butuh kompilasi native), `bcryptjs` (lebih lemah, lambat di JS) |
| `lucide-react` | 1.94.0 | Ikon (PRD), tree-shakeable | — |
| `clsx` + `tailwind-merge` | (cek saat install) | Helper `cn()` kelas Tailwind | boleh dibuang jika `cn()` cukup dengan `clsx` saja |

### 5.2 Dev

| Paket | Versi saat ini | Alasan |
|---|---|---|
| `typescript`, `@types/node`, `@types/react` | stabil terbaru | TypeScript (PRD) |
| `tailwindcss` + `@tailwindcss/postcss` | 4.3.5 | Styling (PRD); v4 berbasis CSS, tanpa `tailwind.config` |
| `drizzle-kit` | 0.31.11 | Generate/jalankan migration |
| `tsx` | (cek saat install) | Menjalankan `scripts/*.ts` (seed, create-admin) |
| `eslint` + `eslint-config-next` | stabil terbaru | Lint (PRD) |
| `prettier` (+ `prettier-plugin-tailwindcss`) | stabil terbaru | Format (PRD) |
| `vitest` | 5.1.2 | Unit + integration test |
| `@playwright/test` | 1.66.1 | E2E + QA responsif (Phase 4–5) |

### 5.3 Sengaja TIDAK dipakai

Auth.js/NextAuth (lihat D1), React Hook Form (form sederhana pakai Server Actions + `useActionState`; ditambah hanya jika editor kompleks benar-benar butuh), `@dnd-kit` (D7), library lightbox (D8), library UI/komponen (shadcn/Radix — primitif kecil ditulis sendiri), library state/fetch (SWR/React Query), Redis, Docker, PM2, CMS eksternal, library toast (pesan inline + `aria-live`).

Total dependency runtime: **±9 paket langsung**.

### 5.4 Runtime di server

Node.js **LTS** (22 atau 24; lingkungan dev Anda Node 24.13.1 → disarankan menyamakan di VPS), MySQL 8, Nginx, certbot. Tanpa Docker.

---

## 6. Risiko dan Mitigasi

| Risiko | Mitigasi |
|---|---|
| Next 16 punya perubahan API (mis. `middleware`→`proxy`, API cache/revalidate) | Verifikasi dokumentasi resmi pada awal Phase 1/2; tidak bergantung pada `proxy` untuk keamanan |
| `sharp` binary berbeda antar OS (dev macOS vs VPS Linux) | Build di VPS (`npm ci`) agar binary sesuai platform |
| Upload besar membebani RAM VPS kecil | Batas 10 MB, maks 2 upload paralel, proses Sharp berurutan per file, `sharp.concurrency` dibatasi |
| File upload hilang saat redeploy | `UPLOAD_DIR` di luar folder release (`shared/uploads`); deploy tidak pernah menyentuhnya; dicek di acceptance test |
| Konten cache tidak ter-update | Tag revalidation di setiap service mutasi; tes E2E "ubah → tampil di public" |
| Kata sandi admin awal bocor | Seed membaca dari env, wajib ganti saat login pertama (flag `must_change_password` opsional di Phase 5) |

---

## 7. Catatan implementasi (penyimpangan dari rancangan awal)

- **Schema dikelompokkan per domain** (`users.ts` = users+sessions+audit_logs, `gallery.ts`, `content.ts`, `media.ts`), bukan satu file per tabel.
- **JSON disimpan sebagai LONGTEXT** lewat custom type (`jsonText`), bukan kolom `JSON`, agar perilaku sama di MySQL 8 dan MariaDB (MariaDB mengembalikan JSON sebagai string).
- **Session fixed 7 hari**, tanpa sliding.
- **Tanpa paket `server-only`** (tidak ada di daftar dependency yang disetujui); `cookies()`/`headers()` sudah gagal di luar request.
- **`AUTH_SECRET` tidak dipakai** (sesi opaque di DB, bukan token bertanda tangan), jadi tidak ada di `.env.example`.
- **`turbopack.root`** diset ke folder project karena ada `package-lock.json` lain di folder induk.

### Phase 2
- **Cache:** `unstable_cache` + tag (`CACHE_TAGS` di `services/public.service.ts`), bukan `use cache`/Cache Components (tidak perlu mengubah model render). Tiap mutasi admin (Phase 3+) wajib invalidasi tag terkait; gunakan `updateTag` di Server Action agar admin langsung melihat perubahan (`revalidateTag(tag, 'max')` bersifat stale-while-revalidate).
- **Render dinamis:** layout public `force-dynamic` agar `next build` tidak butuh database; datanya tetap dari cache bertag. Konsekuensi: respons memakai `Cache-Control: no-store` (tidak masuk bfcache browser).
- **Konten CMS ditambah:** `pages.home` kini juga memuat `servicesSubtitle` dan `cta` (teks section CTA), dengan default agar baris lama tetap valid.
- **Section Clients disembunyikan** selama tidak ada klien aktif (seed menyimpan klien sebagai nonaktif).
- **Gallery** (`/gallery`) masih placeholder sampai Phase 4. Route `/uploads/*` untuk dev dibuat bersama pipeline upload (Phase 3/4); belum ada media di DB sehingga belum dibutuhkan.
- **Placeholder gambar = CSS**, bukan SVG (SVG besar yang dipakai berulang menaikkan TBT mobile dari ±100 ms ke 1,3 s). Folder `public/images/` tidak dipakai.
- **Warna:** `--color-brand-strong` (#d91a2b) untuk tombol dan teks merah di latar terang; #ed1c2e (4,4:1 terhadap putih) hanya untuk dekorasi, ikon, dan teks di latar gelap.
- **Ikon brand sosial** (Instagram/Facebook/YouTube/TikTok) berupa SVG inline karena Lucide 1.x tidak menyertakannya.

### Phase 3
- **Pola mutasi:** semua Server Action admin memakai `runForm` / `runMutation` (`lib/admin/action.ts`): `requireAdmin()` -> validasi Zod di server -> service -> `updateTag` -> redirect dengan flash (`?ok=` / `?err=` hanya berupa kode terdaftar, bukan teks bebas dari URL). Tes statis memastikan tidak ada action tanpa pemeriksaan ini.
- **Form** memakai `onSubmit` + `startTransition` (bukan prop `action`) agar React 19 tidak mereset isian ketika validasi gagal. Admin memerlukan JavaScript.
- **Halaman CRUD** satu file per entitas: form tambah/edit di atas (mode edit via `?edit=<id>`), daftar di bawah. Rute ditambah: `/admin/values`, `/admin/stats` (sesuai rancangan §2.4).
- **Pipeline gambar sudah lengkap di sini** (bukan Phase 4): magic bytes + MIME + ekstensi harus konsisten, Sharp (thumb 480 / optimized 1920, WebP, auto-orient, metadata dibuang, batas 60 MP), file asli di `UPLOAD_DIR/_private/` yang tidak pernah disajikan (Nginx wajib `deny` untuk `/uploads/_private/`).
- **Media yang diganti/dihapus dibersihkan otomatis** bila tidak dipakai lagi (`deleteMediaIfUnused`). Gambar yang diunggah di form tetapi tidak pernah disimpan menjadi yatim; `listUnreferencedMedia()` menyediakan datanya untuk skrip rekonsiliasi (Phase 4/5).
- **Perbaikan keamanan skema:** semua URL dari admin dibatasi `http(s)` / path internal / anchor (sebelumnya `z.url()` meloloskan `javascript:`); `//host` ditolak.
- **Hapus kategori** berisi foto wajib memilih kategori tujuan atau "Tanpa kategori"; foto tidak pernah ikut terhapus.
- **Belum ada:** pemilih media dari pustaka (hanya unggah baru), penghapusan massal, ganti password admin (`/admin/profile`, opsional Phase 5).

### Phase 4
- **Urutan foto** memakai satu `sort_order` global (dinormalkan 10, 20, …). Drag-and-drop dan tombol ◀ ▶ memakai satu operasi "pindah ke sebelum/sesudah foto X" (`computeMove`), sehingga benar pula saat daftar sedang difilter/dipaginasi. Foto baru masuk di urutan paling akhir. Sumber drag disimpan di `ref` (bukan hanya state) agar event cepat tidak membaca nilai usang.
- **Upload gallery**: satu request per foto (maks. 2 paralel, XHR untuk progress); media + entri gallery dibuat bersama dan dibersihkan bila langkah kedua gagal. Default status draft. Route Handler memakai `revalidateTag(tag, { expire: 0 })` karena `updateTag` hanya boleh di Server Action.
- **Visibilitas publik**: foto tampil hanya bila `published` DAN (tanpa kategori ATAU kategori aktif). Foto tanpa kategori hanya muncul di "Semua". Kategori publik = aktif dan punya ≥1 foto published; `/gallery/[slug]` untuk kategori aktif tetapi kosong menampilkan halaman kosong (bukan 404).
- **Publik**: halaman pertama (24 foto) dirender di server; "Muat lebih banyak" memakai `GET /api/gallery?offset=&category=` (read-only, parameter divalidasi, hanya data publik). Lightbox = `<dialog>` modal (fokus terkurung, Esc, ←/→), memuat varian `optimized`; empat gambar pertama `priority` (LCP).
- **Bulk**: publish/unpublish massal (maks. 200). Bulk delete ditunda.
- **Featured** hanya penanda di admin; belum dipakai tampilan publik (butuh keputusan Anda).
- **Rekonsiliasi**: `npm run uploads:reconcile` (laporan) dan `-- --prune` (hapus file yatim >24 jam dan media tak terpakai). File yang hilang dari disk hanya dilaporkan, tidak pernah diubah otomatis.
- **E2E** pada Phase 4 sempat memakai skrip sementara (Chrome DevTools Protocol); digantikan Playwright permanen di Phase 5.

### Phase 5
- **CSP bernonce** dibuat per request di `proxy.ts` (produksi saja); `style-src-attr 'unsafe-inline'` untuk atribut `style=""` (`next/image`, progress bar); script tanpa `unsafe-inline`/`unsafe-eval`. `upgrade-insecure-requests` hanya bila `APP_URL` https. Semua halaman memang dinamis (syarat nonce).
- **Cookie sesi** `__Host-ptp_session` di produksi (`lib/auth/cookie-name.ts`, aman diimpor dari proxy). Sesi kedaluwarsa dibersihkan oportunistik saat login + `npm run maintenance` (juga audit log > 180 hari).
- **404 bermerek tanpa fitur experimental:** rute catch-all `(public)/[...slug]` dan `admin/[...slug]` memanggil `notFound()` sehingga memakai layout masing-masing dan status 404 yang benar (alternatif `globalNotFound` masih experimental).
- **`htmlLimitedBots: /.*/`**: metadata selalu ada di `<head>` awal untuk semua klien (bukan di-stream). Ditemukan lewat Lighthouse (SEO 92 → 100); biaya kecil karena data metadata ter-cache.
- **`robots.ts` dinamis** (`force-dynamic`): sebelumnya diprerender saat build sehingga URL sitemap terkunci pada `APP_URL` waktu build.
- **Logger JSON** (`lib/logger.ts`) menggantikan `console.error`; field bernama password/token/secret/cookie/database_url disamarkan; objek melingkar/dalam dipotong.
- **Ganti password** (`/admin/profile`, sitemap PRD §3.2): dikerjakan karena password awal berasal dari env; wajib password saat ini, 5 kegagalan/15 mnt, menghentikan sesi lain.
- **Pemisahan user DB**: `DATABASE_URL` (runtime DML-saja), `MIGRATE_DATABASE_URL` (DDL), `BACKUP_DATABASE_URL` (baca-saja). Bila tidak diset, migrate/backup jatuh ke `DATABASE_URL`.
- **Rilis berversi** (`releases/<waktu>-<ref>`, symlink `current`/`previous`); `UPLOAD_DIR` di luar rilis. `deploy.sh` tidak mengekspor `.env` ke shell-nya (NODE_ENV=production membuat `npm ci` melewati devDependencies).
- **Nginx**: `listen … ssl http2` (kompatibel 1.24 Ubuntu 24.04); regex `location` untuk `/uploads` berurutan (private → webp aman → sisanya 404); rate limit; `X-Real-IP` ditimpa.
- **Tidak diubah/ditunda:** `Featured` belum dipakai publik, hapus massal foto, pemilih media dari pustaka, 2FA, enkripsi backup bawaan.
