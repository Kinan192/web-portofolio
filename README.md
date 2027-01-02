# Portofolio Muhammad Rizki Ananda

Situs portofolio berbasis Astro + React islands dengan CMS admin buatan sendiri. Berjalan di Cloudflare Workers dengan database D1, gambar di Cloudinary, dan login admin dengan Better Auth (email dan password). Spesifikasi lengkap ada di `Design-system/` (`prd.md`, `architecture.md`, `schema.md`, `DESIGN.md`).

## Persiapan lokal

Butuh Node 22.23.4 atau lebih baru.

```bash
npm install
cp .dev.vars.example .dev.vars          # isi secret lokal (jangan di-commit)
npx wrangler d1 migrations apply portofolio-db --local
npm run admin:create                    # buat akun admin lokal (email + password)
npm run seed:local
npm run dev
```

`admin:create` juga mengisi `BETTER_AUTH_SECRET` di `.dev.vars` bila masih kosong.

`npm run dev` memuat kode mentah (sekitar 10x lebih besar), jadi jangan dipakai untuk menilai kecepatan. Untuk itu jalankan `npm run preview`: versi produksi di http://127.0.0.1:4322. Halaman publiknya di-cache 10 menit seperti di server asli.

Admin ada di `/admin` (login di `/admin/login`). Lupa atau ingin ganti password: jalankan lagi `npm run admin:create`. Akun lama diganti dan semua perangkat otomatis keluar.

## Unggah gambar (Cloudinary)

Buat akun gratis di cloudinary.com, lalu ambil cloud name, API key, dan API secret di Settings → API Keys.

```bash
npm run upload:setup            # mengisi ketiganya, menguji unggahan, lalu menyimpan ke .dev.vars
```

Jalankan ulang `npm run dev` setelahnya. Tanpa Cloudinary situs tetap jalan; hanya tombol unggah yang nonaktif.

Sertifikat boleh berupa PDF: halaman pertamanya diubah menjadi gambar di browser (`fields/pdfToImage.ts`), dan hanya gambarnya yang diunggah. Pembaca PDF-nya dimuat hanya di dashboard, saat file PDF dipilih.

## Foto profil awal

Foto di `public/images/*.webp` diunggah sekali ke Cloudinary, lalu dicatat di tabel `media`:

```bash
npx tsx scripts/upload-images.ts   # menulis scripts/media.json
npm run seed:local             # seed membaca scripts/media.json dan menautkan foto ke profile
```

Seed ditujukan untuk database kosong. Menjalankannya ke database yang sudah berisi akan gagal karena konflik kunci unik, jadi data dari admin tidak tertimpa.

## Mengubah skema

```bash
npx drizzle-kit generate
npx wrangler d1 migrations apply portofolio-db --local
npx wrangler d1 migrations apply portofolio-db --remote   # sebelum deploy
```

File migrasi bernomor di `drizzle/` di-commit. `drizzle/seed.sql` bukan migrasi (dikecualikan lewat `migrations_pattern`).

## Deploy (Cloudflare Workers)

Sekali di awal:

```bash
npx wrangler d1 create portofolio-db          # salin database_id ke wrangler.jsonc
npx wrangler secret put BETTER_AUTH_SECRET    # string acak, misalnya hasil `openssl rand -hex 32`
npx wrangler secret put CLOUDINARY_CLOUD_NAME
npx wrangler secret put CLOUDINARY_API_KEY
npx wrangler secret put CLOUDINARY_API_SECRET
npx wrangler d1 migrations apply portofolio-db --remote
npm run seed:remote
npm run admin:create -- --remote              # buat akun admin produksi
```

`SITE_URL` di `wrangler.jsonc` wajib berisi alamat situs yang sebenarnya. Login admin hanya menerima alamat itu; alamat lain (misalnya `*.workers.dev`) akan gagal.

Setiap rilis:

```bash
npm run build && npx wrangler deploy
```

Ini project **Workers**, bukan Pages. Bila memakai Workers Builds: build command `npm run build`, deploy command `npx wrangler deploy`. Cache halaman publik (Cache API) hanya aktif di domain kustom, tidak di `*.workers.dev`.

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
    hero/                   HeroShowcase: nama berjalan, foto, logo teknologi yang mengorbit
    projects/               WorkSection + WorkGallery (carousel + zoom masuk), ProjectCard, ProjectsListView, ProjectDetail, ProjectGallery
    credentials/            CredentialCard, CredentialsListView, CredentialDetail
    about/                  AboutSection (AboutPortrait potret titik + cerita + fakta dari timeline), SkillsSection = Toolkit (+ TechMarquee, SkillCard) + Journey (+ JourneyEntry) + Certificates (3 terbaru)
    contact/                ContactSection
    admin/
      useAdminForm.ts       Perilaku semua form: belum disimpan, Ctrl+S, lompat ke error
      useRows.ts            Perilaku semua tabel: urutkan, ubah, hapus (dikembalikan bila gagal)
      ui/                   Field, Toggle, TagsField, RowMenu, SaveBar, ConfirmDialog, Toaster, Icon
      fields/               Isian khusus: MarkdownEditor, MediaUpload, IconPicker, LinkListField, TechMultiSelect
      tables/               DataTable (seret/urutkan), TableToolbar, ProjectsTable
      forms/                ProjectForm, CredentialForm, ProfileForm, LoginForm
      resources/            config.ts (isian & kolom tiap menu) + daftar dan panel samping yang sama untuk semuanya
      dashboard/            RecentProjects, StatusGauge (halaman Ringkasan)
      SearchBox.tsx         Pencarian Ctrl+K
  server/
    db/                     Skema Drizzle & client D1
    queries/public/         Query halaman publik per domain (landing, projects, credentials, paths)
    queries/admin/          Query dashboard per domain (dashboard, shell, projects, content, media)
    api/                    Aplikasi Hono: app.ts (daftar route), routes/*, helpers.ts
    auth.ts cache.ts cloudinary.ts cloudinary-sign.ts markdown.ts media.ts password.ts
  lib/                      Kode bersama browser & server: constants, validation (Zod), paths, slug, youtube, format
  styles/
    public.css              Entry gaya situs publik (meng-import file di bawah sesuai urutan)
    tokens.css base.css     Token tema terang/gelap & gaya dasar
    layout/ components/ sections/   Satu file CSS per komponen/section
    admin.css               Entry gaya dashboard (meng-import admin/*.css)
scripts/                    seed.ts (+ legacy-data/ dari versi Next.js), upload-images.ts, create-admin.ts, setup-cloudinary.ts, dummy-data*.sql
drizzle/                    Migrasi SQL hasil drizzle-kit + seed.sql
public/                     Aset statis (CV PDF, foto sumber sebelum diunggah ke Cloudinary)
```

Konvensi:

- Konstanta domain (status, jenis tautan, ukuran halaman, dll.) hanya didefinisikan di `src/lib/constants.ts`.
- URL daftar dibentuk lewat `listPath()` di `src/lib/paths.ts`, jangan ditulis manual.
- Komponen interaktif React (island) memakai `.tsx`; komponen statis memakai `.astro`.

CV tetap file statis `public/Muhammad-Rizki-Ananda-CV.pdf`. Untuk mengganti: timpa file lalu deploy. Path-nya disimpan di `profile.cv_url`.
