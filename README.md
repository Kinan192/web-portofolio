# Portofolio Muhammad Rizki Ananda

Situs portofolio berbasis Astro + React islands dengan CMS admin buatan sendiri. Berjalan di Cloudflare Workers dengan database D1, gambar di Cloudinary, dan login admin dengan password. Spesifikasi lengkap ada di `Design-system/` (`prd.md`, `architecture.md`, `schema.md`, `DESIGN.md`).

## Persiapan lokal

```bash
bun install
cp .dev.vars.example .dev.vars          # isi secret lokal (jangan di-commit)
bun scripts/hash-password.ts '<password>' # salin hasilnya ke ADMIN_PASSWORD_HASH
bunx wrangler d1 migrations apply portofolio-db --local
bun run seed:local
bun run dev
```

`SESSION_SECRET` diisi string acak panjang (misalnya `openssl rand -hex 32`). Isi juga `CLOUDINARY_CLOUD_NAME` dan `CLOUDINARY_API_KEY` di `wrangler.jsonc`, lalu `CLOUDINARY_API_SECRET` di `.dev.vars`, agar upload gambar dari admin berfungsi.

Admin ada di `/admin` (login di `/admin/login`).

## Foto profil awal

Foto di `public/images/*.webp` diunggah sekali ke Cloudinary, lalu dicatat di tabel `media`:

```bash
bun scripts/upload-images.ts   # menulis scripts/media.json
bun run seed:local             # seed membaca scripts/media.json dan menautkan foto ke profile
```

Seed ditujukan untuk database kosong. Menjalankannya ke database yang sudah berisi akan gagal karena konflik kunci unik, jadi data dari admin tidak tertimpa.

## Mengubah skema

```bash
bunx drizzle-kit generate
bunx wrangler d1 migrations apply portofolio-db --local
bunx wrangler d1 migrations apply portofolio-db --remote   # sebelum deploy
```

File migrasi bernomor di `drizzle/` di-commit. `drizzle/seed.sql` bukan migrasi (dikecualikan lewat `migrations_pattern`).

## Deploy (Cloudflare Workers)

Sekali di awal:

```bash
bunx wrangler d1 create portofolio-db          # salin database_id ke wrangler.jsonc
bunx wrangler secret put ADMIN_PASSWORD_HASH
bunx wrangler secret put SESSION_SECRET
bunx wrangler secret put CLOUDINARY_API_SECRET
bunx wrangler d1 migrations apply portofolio-db --remote
bun run seed:remote
```

Setiap rilis:

```bash
bun run build && bunx wrangler deploy
```

Ini project **Workers**, bukan Pages. Bila memakai Workers Builds: build command `bun run build`, deploy command `bunx wrangler deploy`. Cache halaman publik (Cache API) hanya aktif di domain kustom, tidak di `*.workers.dev`.

## Struktur

Arsitektur berbasis komponen: halaman (`pages/`) hanya mengambil data lalu menyusun komponen; komponen dikelompokkan per fitur dan tidak menulis query sendiri.

```text
src/
  pages/                    Route (tipis): ambil data dari server/queries, render komponen
    projects/               /projects, /projects/page/[n], /projects/category/[slug](/page/[n]), /projects/[slug]
    certifications/         Pola yang sama dengan /projects
    admin/                  Dashboard admin (/admin/*)
    api/[...path].ts        Mount API Hono
  components/
    layout/                 BaseLayout, DynamicIsland (navbar), PageHeader, SiteFooter
    ui/                     Komponen umum: Arrow, Pagination, CategoryFilter, RelatedList, FlipDialog, ikon, tema
    hero/                   Hero, tautan sosial, marquee teknologi
    projects/               WorkGallery (carousel), ProjectCard, ProjectsListView, ProjectDetail, ProjectGallery
    credentials/            CredentialCard, CredentialsListView, CredentialDetail
    about/                  AboutSection = AboutIntro + Toolkit + Journey (+ JourneyCard) + CredentialsBanner
    contact/                ContactSection
    admin/
      ui/                   Field, TextField, SelectField, Toggle, TagsField, ConfirmDialog, Toaster, StatusBadge
      fields/               Field khusus: SlugField, MarkdownEditor, MediaUpload, LinkListField, TechMultiSelect
      tables/               DataTable (drag/urutkan), ProjectsTable
      forms/                ProjectForm, CredentialForm, ProfileForm, LoginForm
      resources/            Konfigurasi & UI CRUD generik (sosial, timeline, teknologi, skill, kategori)
  server/
    db/                     Skema Drizzle & client D1
    queries/public/         Query halaman publik per domain (landing, projects, credentials, paths)
    queries/admin.ts        Query halaman admin
    api/                    Aplikasi Hono: app.ts (daftar route), routes/*, helpers.ts
    auth.ts cache.ts cloudinary.ts markdown.ts
  lib/                      Kode bersama browser & server: constants, validation (Zod), paths, slug, youtube, format
  styles/
    public.css              Entry gaya situs publik (meng-import file di bawah sesuai urutan)
    tokens.css base.css     Token tema terang/gelap & gaya dasar
    layout/ components/ sections/   Satu file CSS per komponen/section
    admin.css               Gaya dashboard admin
scripts/                    seed.ts (+ legacy-data/ dari versi Next.js), upload-images.ts, hash-password.ts, dummy-data*.sql
drizzle/                    Migrasi SQL hasil drizzle-kit + seed.sql
public/                     Aset statis (CV PDF, foto sumber sebelum diunggah ke Cloudinary)
```

Konvensi:

- Konstanta domain (status, jenis tautan, ukuran halaman, dll.) hanya didefinisikan di `src/lib/constants.ts`.
- URL daftar dibentuk lewat `listPath()` di `src/lib/paths.ts`, jangan ditulis manual.
- Komponen interaktif React (island) memakai `.tsx`; komponen statis memakai `.astro`.

CV tetap file statis `public/Muhammad-Rizki-Ananda-CV.pdf`. Untuk mengganti: timpa file lalu deploy. Path-nya disimpan di `profile.cv_url`.
