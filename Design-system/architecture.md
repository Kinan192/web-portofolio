# Arsitektur Portofolio (Fase 2)

Status: rancangan fase 2 · Pembaruan: 12 Desember 2026
Menggantikan: arsitektur Next.js static export (arsip di `archive/architecture-v1.md`)

## 1. Stack

| Lapisan | Pilihan | Alasan |
| --- | --- | --- |
| Framework | **Astro** + adapter `@astrojs/node` | Situs konten dengan JS minimal, SSR dan prerender per halaman, berjalan di server sendiri |
| Komponen interaktif | **React islands** (`@astrojs/react`) | Dynamic Island, Work Gallery, marquee, dan form admin dipindah dari kode React yang sudah ada |
| API admin | **Hono**, dipasang di route Astro `/api/[...path]` | Routing dan middleware rapi, validasi dengan Zod |
| Database | **SQLite** satu file lewat `@libsql/client` | Situs jarang ditulis dan hanya ada satu admin. Tidak perlu server database terpisah, cadangannya satu file |
| ORM | **Drizzle ORM** + `drizzle-kit` | Skema bertipe, file migrasi SQL di-commit |
| Media | **Cloudinary** (paket Free) | Gratis tanpa kartu kredit, otomatis resize + WebP/AVIF lewat URL. R2 tidak dipakai karena menagih otomatis bila melewati kuota |
| Auth admin | **Better Auth** (email + password, sesi di database sendiri) | Satu akun admin, pendaftaran dimatikan. Lihat §7 |
| Styling | CSS biasa + token CSS custom properties (lihat `DESIGN.md`) | Melanjutkan CSS per fitur yang sudah ada. Tailwind dilepas karena hampir tidak dipakai |
| Markdown | `marked` + `sanitize-html` di server | Case study proyek ditulis dalam Markdown |
| Validasi | **Zod** | Dipakai bersama oleh form admin dan API |
| Tooling | **npm** (install dan script lokal), **tsx** (skrip TypeScript) | Node 24, sama dengan image produksi |
| Hosting | **Dokploy** di homelab, satu container dari `Dockerfile` | Satu deploy untuk situs, admin, dan API, tanpa biaya paket |

## 2. Gambaran sistem

```text
Pengunjung ──► Traefik (HTTPS) ──► server.mjs ──► aset statis (/_astro, /images)
                                       │
                                       ▼
                              cache halaman di memori? ──ya──► HTML
                                       │tidak
                                       ▼
                                   Astro SSR ──► SQLite (/data/portofolio.db)

Admin ──► Login Better Auth (email + password)
              │ cookie sesi
              ▼
         /admin (Astro + React islands)
         /api/admin/* (Hono) ──► SQLite (tulis)
                             ──► Cloudinary Admin API (hapus gambar)
                             ──► kosongkan cache halaman

Upload gambar: browser ──(signature dari /api/admin/media/sign)──► Cloudinary
Gambar publik: res.cloudinary.com/<cloud>/image/upload/f_auto,q_auto,w_800/<public_id>
```

## 3. Struktur proyek

```text
portofolio/
  astro.config.mjs
  Dockerfile  server.mjs       image dan server produksi
  drizzle.config.ts
  drizzle/                     file migrasi SQL hasil drizzle-kit (di-commit)
  scripts/
    lib/database.mjs           lokasi database dan migrasi
    export-database.ts         salinan database utuh
    seed.ts                    konversi data lama src/data/*.ts → SQL seed
  public/                      favicon, fonts self-host, og default
  src/
    pages/
      index.astro              landing (Home, Work Gallery, About, Contact)
      projects/index.astro
      projects/[slug].astro
      certifications/index.astro
      certifications/[slug].astro
      404.astro                prerender
      admin/                   halaman admin (.astro + island React)
        index.astro
        projects/index.astro
        projects/new.astro
        projects/[id].astro
        credentials/… profile.astro socials.astro timeline.astro technologies.astro skills.astro
      api/[...path].ts         mount aplikasi Hono
    server/
      api/                     Hono: app.ts, routes/projects.ts, routes/media.ts, …
      db/schema.ts             skema Drizzle (lihat schema.md)
      db/client.ts             getDb() → drizzle(libsql)
      queries/public/          query baca halaman publik
      queries/admin/           query baca dashboard: dashboard, shell, projects, content, media
      media.ts                 membersihkan gambar yang tidak dipakai lagi
      auth.ts                  konfigurasi Better Auth
      cache.ts                 cache halaman di memori
      cloudinary.ts            buat signature upload, URL gambar, hapus aset
      markdown.ts              render + sanitasi
    components/
      layout/                  BaseLayout.astro, DynamicIsland.tsx, SiteFooter.astro
      hero/                    HeroShowcase.astro, SocialLinks.astro, TechStack.tsx, useMarquee.ts
      projects/                ProjectsSection.tsx, ProjectCard.astro, ProjectPreview.astro, YouTubeLite.astro
      about/  contact/  ui/
      admin/                   AdminShell.astro, useAdminForm.ts, useRows.ts, forms/, fields/, tables/, resources/, ui/
    lib/
      validation.ts            skema Zod bersama (form & API)
      youtube.ts               ekstrak & validasi ID video
      slug.ts
    styles/
      tokens.css               semua token desain
      base.css                 reset, tipografi, utilitas (.container, .panel, .button…)
      navigation.css hero.css tech-stack.css projects.css about.css contact.css footer.css
      admin.css                mengimpor admin/*.css
    middleware.ts              lindungi /admin & /api/admin, set header keamanan
    env.d.ts
```

## 4. Rendering dan cache

Konten profil, sosial, dan proyek dikelola dari CMS, jadi halaman publik dirender di server (SSR), bukan dibuat saat build. Supaya tetap cepat dan hemat kuota:

| Halaman | Mode | Cache |
| --- | --- | --- |
| `/`, `/projects/…`, `/certifications/…` | SSR | Disimpan di memori server sampai ada perubahan, paling lama 24 jam. Browser: `public, max-age=60` |
| `/404` | Prerender (`export const prerender = true`) | Aset statis |
| `/_astro/*` | Aset statis | `immutable`, 1 tahun (nama file berubah bila isinya berubah) |
| Gambar | Langsung dari CDN Cloudinary | Diatur Cloudinary |
| `/admin/*`, `/api/*` | SSR | `no-store` |

Setiap penulisan lewat API admin mengosongkan seluruh cache (`middleware.ts`), jadi perubahan langsung terlihat. Cache ada di memori satu proses, karena itu aplikasi dijalankan dengan satu replika.

## 5. Akses data

- `src/server/db/client.ts` membuat instance Drizzle dari `@libsql/client`, dibuka sekali untuk seluruh aplikasi. Lokasi file diatur `DATABASE_PATH` (bawaan `data/portofolio.db`, di container `/data/portofolio.db`).
- Mode WAL aktif: pengunjung tetap bisa membaca saat dashboard menulis. Migrasi dijalankan `prepareDatabase()` sebelum server menerima permintaan.
- Halaman `.astro` memanggil fungsi di `src/server/queries/*` (misalnya `getLandingData()`), bukan menulis query langsung di halaman.
- `getLandingData()` menggabungkan query dengan `db.batch([...])` supaya semua data landing dibaca dalam satu transaksi.
- Query publik selalu memfilter `status = 'published'`.

## 6. API admin (Hono)

Semua endpoint di bawah `/api/admin`, dengan body JSON yang divalidasi Zod dari `lib/validation.ts`.

| Method & path | Fungsi |
| --- | --- |
| `GET /api/admin/projects` | Daftar semua proyek (termasuk draft) |
| `POST /api/admin/projects` | Buat proyek, beserta tautan dan teknologinya |
| `GET/PUT/DELETE /api/admin/projects/:id` | Detail, ubah, hapus. Gambar yang tidak dipakai lagi ikut dihapus |
| `PATCH /api/admin/projects/:id` | Ubah cepat dari tabel: `status`, `isFeatured` |
| `PATCH /api/admin/projects/reorder` | Simpan urutan `[{id, sortOrder}]` |
| `POST /api/admin/media/sign` | Membuat `{timestamp, signature, apiKey, cloudName, folder}` untuk signed upload dari browser |
| `POST /api/admin/media` | Mencatat hasil upload Cloudinary (`public_id`, `version`, `width`, `height`, `bytes`, `format`) ke tabel `media` |
| `DELETE /api/admin/media/:id` | Membuang unggahan yang batal dipakai. Ditolak (409) bila masih dipakai |
| `…/categories`, `…/credentials`, `…/timeline`, `…/skills`, `…/technologies`, `…/socials` | CRUD + reorder dari satu pabrik route (`routes/resource.ts`) dengan `beforeSave`/`beforeDelete` per menu |
| `GET/PUT /api/admin/profile` | Profil singleton |
| `GET /api/admin/search` | Judul semua isi untuk kotak pencarian (disaring di browser) |

Penulisan multi-tabel (proyek + tautan + teknologi) memakai `db.batch()` supaya atomik.

Galat selalu berbentuk `{ error, fields? }`; kolom unik yang bentrok diterjemahkan jadi 409 di `app.onError`. Hapus gambar dilakukan setelah data tersimpan: bila Cloudinary gagal, baris `media` dibiarkan dan dicatat di log.

## 7. Autentikasi admin

Login memakai **Better Auth** (`src/server/auth.ts`) dengan adapter Drizzle dan database yang sama.

- Satu akun admin dengan email dan password. Pendaftaran lewat situs dimatikan (`disableSignUp`). Akun dibuat atau diganti dengan `npm run admin:create` (produksi: di terminal container); perintah itu juga mengeluarkan semua perangkat.
- Endpoint Better Auth dipasang di `/api/auth/*` lewat Hono. Form login dan tombol keluar memakai `authClient`.
- Sesi disimpan di tabel `session`, dikirim sebagai cookie `HttpOnly; Secure; SameSite=Strict`, dan berlaku 7 hari tanpa perpanjangan otomatis.
- `middleware.ts` mengecek sesi untuk `/admin/*` dan `/api/admin/*`. Kalau tidak valid, `/admin` diarahkan ke `/admin/login` dan API menjawab 401.
- Maksimal 5 percobaan login per 15 menit per IP (berhasil maupun gagal), dicatat di tabel `rate_limit`. Tidak aktif di lokal.
- Password di-hash dengan PBKDF2-SHA256 (`src/server/password.ts`), bukan scrypt bawaan Better Auth. Lebih ringan untuk server kecil.
- Hanya host dari `SITE_URL` yang diterima di produksi; di lokal `localhost` dan `127.0.0.1`. Semua permintaan tulis dari origin lain ditolak 403.
- IP pengunjung diambil dari header `CLIENT_IP_HEADER` (bawaan `x-forwarded-for` dari Traefik; lewat Cloudflare Tunnel `cf-connecting-ip`).

Lapisan tambahan opsional: Cloudflare Access di depan `/admin*` dan `/api/admin*`.

## 8. Media (Cloudinary)

- Akun Cloudinary paket **Free**. Semua gambar disimpan di folder `portofolio/` dengan subfolder `projects/`, `profile/`, `gallery/`.
- **Signed upload langsung dari browser:**
  1. Form admin meminta signature ke `POST /api/admin/media/sign`. Server menghitung SHA-1 dari parameter upload + `CLOUDINARY_API_SECRET` (Web Crypto `crypto.subtle.digest`).
  2. Browser mengirim file ke `https://api.cloudinary.com/v1_1/<cloud>/image/upload` dengan signature tersebut. File tidak melewati server.
  3. Respons Cloudinary dikirim ke `POST /api/admin/media` untuk dicatat di tabel `media`.
- Parameter upload: `folder`, `eager=c_limit,w_2000` (gambar sangat besar disimpan maksimal 2000 px), `allowed_formats=jpg,png,webp`.
- **URL tampil** dibentuk di `cloudinary.ts`: `https://res.cloudinary.com/<cloud>/image/upload/f_auto,q_auto,c_limit,w_<lebar>/v<version>/<public_id>`. Lebar yang dipakai hanya **400, 800, 1200, 1600** (untuk `srcset`), supaya transformasi yang dibuat sedikit dan hemat kuota.
- **Hapus:** server memanggil Admin API `destroy` (signed) saat gambar atau proyek dihapus.
- **CV (PDF)** tidak di Cloudinary, karena akun gratis secara default memblokir pengiriman PDF. CV diunggah lewat dashboard (`POST /api/admin/profile/cv`), disimpan di folder `cv` di samping database (`src/server/cv.ts`), dan dikirim oleh `/cv/<nama>.pdf` tanpa cache. File baru mulai dipakai setelah profil disimpan; file lama lalu dihapus.
- Kalau nanti mau pindah layanan, cukup ganti `cloudinary.ts` dan isi tabel `media`. Komponen hanya menerima URL.

## 9. Konfigurasi

Semua pengaturan lewat variabel lingkungan: `.env` di komputer sendiri (tidak masuk repo), menu Environment di Dokploy. Daftar dan penjelasannya ada di `.env.example`; nilainya dibaca lewat `src/server/env.ts`.

Yang rahasia: `BETTER_AUTH_SECRET`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`.

## 10. Alur kerja

```bash
npm install
npm run db:seed                 # isi data awal (database kosong)
npm run dev                     # migrasi otomatis, lalu astro dev

npx drizzle-kit generate        # ubah skema: buat file SQL di drizzle/
npm run preview                 # build dan jalankan seperti di produksi
```

Langkah deploy, pemindahan data, dan cadangan ada di `README.md`.

## 11. Pemetaan migrasi Next.js → Astro

| Sekarang (Next.js) | Fase 2 (Astro) |
| --- | --- |
| `src/app/layout.tsx` | `src/components/layout/BaseLayout.astro` (head, font, meta, CSS) |
| `src/app/page.tsx` | `src/pages/index.astro` |
| `src/app/projects/[slug]/page.tsx` + `generateStaticParams` | `src/pages/projects/[slug].astro` (SSR, data dari database) |
| Komponen tanpa state (`about-section`, `contact-section`, `hero-showcase`, `social-links`, `site-footer`, `project-card`, `project-preview`) | Ditulis ulang sebagai `.astro`. Markup dan class CSS tetap sama |
| `dynamic-island.tsx`, `projects-section.tsx`, `tech-stack.tsx` + `use-marquee.ts` | Dipakai ulang sebagai React island: `client:load` (Dynamic Island) dan `client:visible` (gallery, marquee). Data dikirim lewat props, bukan import `@/data` |
| `next/link` `<Link>` | `<a>` biasa |
| `src/data/*.ts` | Seed awal ke database lewat `scripts/seed.ts`, lalu file data dihapus |
| `src/types/content.ts` | Tipe hasil inferensi Drizzle (`typeof projects.$inferSelect`) |
| `src/app/globals.css` + `src/styles/*` | `styles/tokens.css` + `styles/base.css` + CSS fitur yang sama |
| `public/images/*.webp` (foto) | Diunggah ke Cloudinary saat seed, lalu dipakai lewat `profile.photo_media_id` |
| Font Google `@import` | Self-host via `@fontsource/space-grotesk` dan `@fontsource/dm-sans` |
| `next.config.js`, `.next/`, `.next-dev/`, `out/`, Tailwind/PostCSS config | Dihapus setelah tahap 5 |

## 12. Batas yang diperhatikan

| Bagian | Batas | Dampak ke desain |
| --- | --- | --- |
| Server homelab | CPU, RAM, dan kecepatan unggah internet rumah | Cache halaman di memori, kompresi, gambar dari CDN Cloudinary |
| SQLite | Satu penulis pada satu waktu | Cukup untuk satu admin. Satu replika saja |
| Cloudinary Free | Kuota kredit bulanan (penyimpanan + transformasi + bandwidth), tanpa kartu | Lebar gambar dibatasi 4 ukuran, `eager` limit 2000 px, CV tidak di Cloudinary |

Tidak ada layanan berbayar atau yang menagih otomatis. Angka kuota Cloudinary bisa diubah penyedia, jadi cek lagi saat setup.
