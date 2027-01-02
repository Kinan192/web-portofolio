# Arsitektur Portofolio (Fase 2)

Status: rancangan fase 2 · Pembaruan: 12 Desember 2026
Menggantikan: arsitektur Next.js static export (arsip di `archive/architecture-v1.md`)

## 1. Stack

| Lapisan | Pilihan | Alasan |
| --- | --- | --- |
| Framework | **Astro** + adapter `@astrojs/cloudflare` | Situs konten dengan JS minimal, adapter Cloudflare resmi, SSR dan prerender per halaman |
| Komponen interaktif | **React islands** (`@astrojs/react`) | Dynamic Island, Work Gallery, marquee, dan form admin dipindah dari kode React yang sudah ada |
| API admin | **Hono**, dipasang di route Astro `/api/[...path]` | Routing dan middleware rapi, validasi dengan Zod, berjalan di Workers |
| Database | **Cloudflare D1** (SQLite) | Gratis, binding langsung dari Worker |
| ORM | **Drizzle ORM** + `drizzle-kit` | Skema bertipe, file migrasi SQL di-commit |
| Media | **Cloudinary** (paket Free) | Gratis tanpa kartu kredit, otomatis resize + WebP/AVIF lewat URL. R2 tidak dipakai karena menagih otomatis bila melewati kuota |
| Auth admin | **Better Auth** (email + password, sesi di D1) | Satu akun admin, pendaftaran dimatikan. Lihat §7 |
| Styling | CSS biasa + token CSS custom properties (lihat `DESIGN.md`) | Melanjutkan CSS per fitur yang sudah ada. Tailwind dilepas karena hampir tidak dipakai |
| Markdown | `marked` + `sanitize-html` di server | Case study proyek ditulis dalam Markdown |
| Validasi | **Zod** | Dipakai bersama oleh form admin dan API |
| Tooling | **npm** (install dan script lokal), **tsx** (skrip TypeScript), **Wrangler** (D1, secret, deploy) | Butuh Node 22.23.4 atau lebih baru. Di produksi kode dijalankan runtime Workers |
| Hosting | **Cloudflare Workers** (static assets + SSR) | Satu deploy untuk situs, admin, dan API |

## 2. Gambaran sistem

```text
Pengunjung ──► Cloudflare edge ──► cache halaman? ──ya──► HTML dari cache
                                        │tidak
                                        ▼
                          Worker (Astro SSR) ──► D1 (konten)
                                        │
                                        └─► aset statis (/_astro, /fonts) gratis & tak terbatas

Admin ──► Login Better Auth (email + password)
              │ JWT
              ▼
         Worker: /admin (Astro + React islands)
                 /api/admin/* (Hono) ──► D1 (tulis)
                                     ──► Cloudinary Admin API (hapus gambar)
                                     ──► purge cache halaman publik

Upload gambar: browser ──(signature dari /api/admin/media/sign)──► Cloudinary
Gambar publik: res.cloudinary.com/<cloud>/image/upload/f_auto,q_auto,w_800/<public_id>
```

## 3. Struktur proyek

```text
portofolio/
  astro.config.mjs
  wrangler.jsonc               binding DB (D1), vars
  drizzle.config.ts
  drizzle/                     file migrasi SQL hasil drizzle-kit (di-commit)
  scripts/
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
      db/client.ts             getDb() → drizzle(env.DB)
      queries/public/          query baca halaman publik
      queries/admin/           query baca dashboard: dashboard, shell, projects, content, media
      media.ts                 membersihkan gambar yang tidak dipakai lagi
      auth.ts                  konfigurasi Better Auth
      cache.ts                 helper cache edge + purge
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

| Halaman | Mode | Cache edge |
| --- | --- | --- |
| `/`, `/projects`, `/projects/[slug]`, `/certifications`, `/certifications/[slug]` | SSR | `Cache-Control: public, max-age=60, s-maxage=600`, disimpan lewat Cache API |
| `/404` | Prerender (`export const prerender = true`) | Aset statis |
| Gambar | Langsung dari CDN Cloudinary | Diatur Cloudinary. Tidak memakai kuota Worker |
| `/admin/*`, `/api/*` | SSR | `no-store` |

**Purge:** setiap kali API admin menulis data, `cache.ts` menghapus kunci cache untuk URL publik yang terdampak (misalnya `/`, `/projects`, `/projects/<slug>`). Perubahan langsung terlihat. Kalau purge gagal, cache tetap kedaluwarsa paling lama 10 menit.

Catatan: Cache API hanya aktif di domain kustom, tidak di `*.workers.dev`. Di `workers.dev` situs tetap berfungsi, hanya setiap request menjalankan Worker.

## 5. Akses data

- `src/server/db/client.ts` membuat instance Drizzle dari binding: `import { env } from 'cloudflare:workers'` lalu `drizzle(env.DB, { schema })`.
- Halaman `.astro` memanggil fungsi di `src/server/queries/*` (misalnya `getLandingData()`), bukan menulis query langsung di halaman.
- `getLandingData()` menggabungkan query dengan `db.batch([...])` supaya landing cukup **1 round-trip** ke D1. Ini menjaga pemakaian jauh di bawah batas 50 query per request di paket gratis.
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

Login memakai **Better Auth** (`src/server/auth.ts`) dengan adapter Drizzle dan database D1.

- Satu akun admin dengan email dan password. Pendaftaran lewat situs dimatikan (`disableSignUp`). Akun dibuat atau diganti dengan `npm run admin:create` (produksi: `-- --remote`); perintah itu juga mengeluarkan semua perangkat.
- Endpoint Better Auth dipasang di `/api/auth/*` lewat Hono. Form login dan tombol keluar memakai `authClient`.
- Sesi disimpan di tabel `session`, dikirim sebagai cookie `HttpOnly; Secure; SameSite=Strict`, dan berlaku 7 hari tanpa perpanjangan otomatis.
- `middleware.ts` mengecek sesi untuk `/admin/*` dan `/api/admin/*`. Kalau tidak valid, `/admin` diarahkan ke `/admin/login` dan API menjawab 401.
- Maksimal 5 percobaan login per 15 menit per IP (berhasil maupun gagal), dicatat di tabel `rate_limit`. Tidak aktif di lokal.
- Password di-hash dengan PBKDF2-SHA256 (`src/server/password.ts`), bukan scrypt bawaan Better Auth. Saat diukur di Node, scrypt butuh sekitar 80 ms CPU dan PBKDF2 sekitar 12 ms, sedangkan batas paket gratis Workers 10 ms.
- Hanya host dari `SITE_URL` yang diterima di produksi; di lokal `localhost` dan `127.0.0.1`.

Lapisan tambahan opsional: Cloudflare Access di depan `/admin*` dan `/api/admin*`.

## 8. Media (Cloudinary)

- Akun Cloudinary paket **Free**. Semua gambar disimpan di folder `portofolio/` dengan subfolder `projects/`, `profile/`, `gallery/`.
- **Signed upload langsung dari browser:**
  1. Form admin meminta signature ke `POST /api/admin/media/sign`. Worker menghitung SHA-1 dari parameter upload + `CLOUDINARY_API_SECRET` (Web Crypto `crypto.subtle.digest`).
  2. Browser mengirim file ke `https://api.cloudinary.com/v1_1/<cloud>/image/upload` dengan signature tersebut. File tidak melewati Worker, jadi tidak membebani CPU 10 ms.
  3. Respons Cloudinary dikirim ke `POST /api/admin/media` untuk dicatat di tabel `media`.
- Parameter upload: `folder`, `eager=c_limit,w_2000` (gambar sangat besar disimpan maksimal 2000 px), `allowed_formats=jpg,png,webp`.
- **URL tampil** dibentuk di `cloudinary.ts`: `https://res.cloudinary.com/<cloud>/image/upload/f_auto,q_auto,c_limit,w_<lebar>/v<version>/<public_id>`. Lebar yang dipakai hanya **400, 800, 1200, 1600** (untuk `srcset`), supaya transformasi yang dibuat sedikit dan hemat kuota.
- **Hapus:** Worker memanggil Admin API `destroy` (signed) saat gambar atau proyek dihapus.
- **CV (PDF)** tidak di Cloudinary, karena akun gratis secara default memblokir pengiriman PDF. CV tetap `public/Muhammad-Rizki-Ananda-CV.pdf`. Untuk mengganti: timpa file lalu deploy. Path-nya disimpan di `profile.cv_url`.
- Kalau nanti mau pindah layanan, cukup ganti `cloudinary.ts` dan isi tabel `media`. Komponen hanya menerima URL.

## 9. Konfigurasi

`wrangler.jsonc` (ringkas):

```jsonc
{
  "name": "portofolio",
  "main": "./dist/_worker.js/index.js",
  "compatibility_date": "2026-12-01",
  "compatibility_flags": ["nodejs_compat"],
  "assets": { "directory": "./dist", "binding": "ASSETS" },
  "d1_databases": [
    { "binding": "DB", "database_name": "portofolio-db", "database_id": "<id>", "migrations_dir": "drizzle" }
  ],
  "vars": {
    "SITE_URL": "https://<domain>"
  }
}
```

Secret (lewat `wrangler secret put`): `BETTER_AUTH_SECRET`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`. Lokal: `.dev.vars`, yang wajib masuk `.gitignore`.

Path `main` dan `assets` mengikuti keluaran adapter versi yang dipakai. Cek dokumentasi `@astrojs/cloudflare` saat setup.

## 10. Alur kerja

```bash
npm install
npx wrangler d1 migrations apply portofolio-db --local   # DB lokal
npm run seed:local                                         # isi data awal
npm run dev                                                # astro dev, binding lokal via platform proxy

# ubah skema
npx drizzle-kit generate                                  # buat file SQL di drizzle/
npx wrangler d1 migrations apply portofolio-db --local
npx wrangler d1 migrations apply portofolio-db --remote   # sebelum deploy

# deploy
npm run build && npx wrangler deploy
```

Deploy otomatis (opsional): hubungkan repo ke **Workers Builds** dengan build command `npm run build` dan deploy command `npx wrangler deploy`. Ini project **Workers**, bukan Pages, dan tidak memakai OpenNext.

## 11. Pemetaan migrasi Next.js → Astro

| Sekarang (Next.js) | Fase 2 (Astro) |
| --- | --- |
| `src/app/layout.tsx` | `src/components/layout/BaseLayout.astro` (head, font, meta, CSS) |
| `src/app/page.tsx` | `src/pages/index.astro` |
| `src/app/projects/[slug]/page.tsx` + `generateStaticParams` | `src/pages/projects/[slug].astro` (SSR, data dari D1) |
| Komponen tanpa state (`about-section`, `contact-section`, `hero-showcase`, `social-links`, `site-footer`, `project-card`, `project-preview`) | Ditulis ulang sebagai `.astro`. Markup dan class CSS tetap sama |
| `dynamic-island.tsx`, `projects-section.tsx`, `tech-stack.tsx` + `use-marquee.ts` | Dipakai ulang sebagai React island: `client:load` (Dynamic Island) dan `client:visible` (gallery, marquee). Data dikirim lewat props, bukan import `@/data` |
| `next/link` `<Link>` | `<a>` biasa |
| `src/data/*.ts` | Seed awal ke D1 lewat `scripts/seed.ts`, lalu file data dihapus |
| `src/types/content.ts` | Tipe hasil inferensi Drizzle (`typeof projects.$inferSelect`) |
| `src/app/globals.css` + `src/styles/*` | `styles/tokens.css` + `styles/base.css` + CSS fitur yang sama |
| `public/images/*.webp` (foto) | Diunggah ke Cloudinary saat seed, lalu dipakai lewat `profile.photo_media_id` |
| Font Google `@import` | Self-host via `@fontsource/space-grotesk` dan `@fontsource/dm-sans` |
| `next.config.js`, `.next/`, `.next-dev/`, `out/`, Tailwind/PostCSS config | Dihapus setelah tahap 5 |

## 12. Batas free tier yang diperhatikan

| Layanan | Batas yang relevan | Dampak ke desain |
| --- | --- | --- |
| Workers | 100.000 request/hari, 10 ms CPU/request | Cache edge untuk halaman publik, render ringan |
| Static assets | Gratis dan tak terbatas | CSS/JS/font dilayani sebagai aset |
| D1 | 500 MB/database, 5 GB/akun, 50 query per invocation, kuota baca/tulis harian (reset 00:00 UTC = 07:00 WIB) | `db.batch`, indeks pada kolom filter, cache |
| Cloudinary Free | Kuota kredit bulanan (penyimpanan + transformasi + bandwidth), tanpa kartu | Lebar gambar dibatasi 4 ukuran, `eager` limit 2000 px, CV tidak di Cloudinary |
| Login admin | Better Auth gratis, berjalan di Worker dan D1 sendiri | Password memakai PBKDF2 supaya hemat CPU |

Prinsipnya: **hanya memakai layanan yang berhenti, bukan menagih, saat kuota gratis habis**, dan tidak ada layanan yang membutuhkan kartu kredit. Angka kuota bisa diubah penyedia, jadi cek lagi saat setup.
