# Portofolio Muhammad Rizki Ananda

Situs portofolio berbasis Astro + React islands dengan CMS admin buatan sendiri. Berjalan sebagai satu container Node di server sendiri (Dokploy) dengan database SQLite, gambar di Cloudinary, dan login admin dengan Better Auth (email dan password). Spesifikasi lengkap ada di `Design-system/` (`prd.md`, `architecture.md`, `schema.md`, `DESIGN.md`).

## Persiapan lokal

Butuh Node 24 atau lebih baru.

```bash
npm install
npm run admin:create            # buat akun admin lokal (email + password)
npm run db:seed                 # isi data awal
npm run dev
```

`admin:create` juga membuat `.env` dan mengisi `BETTER_AUTH_SECRET` bila masih kosong. Database lokal ada di `data/portofolio.db`; migrasinya dijalankan otomatis oleh `npm run dev`. `.env` dan `data/` tidak masuk repo.

`npm run dev` memuat kode mentah (sekitar 10x lebih besar), jadi jangan dipakai untuk menilai kecepatan. Untuk itu jalankan `npm run preview`: versi produksi di http://127.0.0.1:4322. Halaman publiknya disimpan di memori seperti di server asli.

Admin ada di `/admin` (login di `/admin/login`). Lupa atau ingin ganti password: jalankan lagi `npm run admin:create`. Akun lama diganti dan semua perangkat otomatis keluar.

## Unggah gambar (Cloudinary)

Buat akun gratis di cloudinary.com, lalu ambil cloud name, API key, dan API secret di Settings → API Keys.

```bash
npm run upload:setup            # mengisi ketiganya, menguji unggahan, lalu menyimpan ke .env
```

Jalankan ulang `npm run dev` setelahnya. Tanpa Cloudinary situs tetap jalan; hanya tombol unggah yang nonaktif.

Sertifikat boleh berupa PDF: halaman pertamanya diubah menjadi gambar di browser (`fields/pdfToImage.ts`), dan hanya gambarnya yang diunggah. Pembaca PDF-nya dimuat hanya di dashboard, saat file PDF dipilih.

## Foto profil awal

Foto di `public/images/*.webp` diunggah sekali ke Cloudinary, lalu dicatat di tabel `media`:

```bash
npx tsx scripts/upload-images.ts   # menulis scripts/media.json
npm run db:seed                    # seed membaca scripts/media.json dan menautkan foto ke profile
```

Seed ditujukan untuk database kosong. Menjalankannya ke database yang sudah berisi akan gagal karena konflik kunci unik, jadi data dari admin tidak tertimpa.

## Mengubah skema

```bash
npx drizzle-kit generate        # membuat file migrasi baru di drizzle/
npm run db:migrate              # menjalankannya di database lokal
```

File migrasi bernomor di `drizzle/` di-commit. Di server, migrasi yang belum pernah dijalankan diterapkan otomatis saat container menyala. `drizzle/seed.sql` bukan migrasi dan tidak masuk repo.

## Deploy (Dokploy)

Aplikasi dibangun dari `Dockerfile` dan berjalan di port 3000. Semua data ada di satu file, `/data/portofolio.db`, jadi **volume di `/data` wajib dipasang**. Tanpa volume, data hilang di setiap rilis.

Sekali di awal:

1. Buat Application dari repo GitHub, Build Type **Dockerfile**.
2. Environment:

   | Variabel | Isi |
   | --- | --- |
   | `SITE_URL` | Alamat situs yang sebenarnya, misalnya `https://rizki.example.com`. Login admin hanya menerima alamat ini |
   | `BETTER_AUTH_SECRET` | String acak baru, misalnya hasil `openssl rand -hex 32` |
   | `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Sama dengan `.env` lokal |
   | `CLIENT_IP_HEADER` | Hanya bila lewat Cloudflare Tunnel: `cf-connecting-ip` |

3. Advanced → Volumes: Volume Mount bernama `portofolio-data` ke `/data`.
4. Domains: arahkan domain ke port container `3000`, aktifkan HTTPS.
5. Deploy, lalu isi datanya (lihat di bawah).

Jalankan **satu** replika saja: SQLite dan cache halaman tidak dibagi antar-container.

### Memindahkan isi dari komputer ke server

```bash
npm run db:export               # di komputer: menulis data/export/portofolio-<waktu>.db
```

Salin file itu ke server sebagai `/root/portofolio.db`. Hentikan aplikasinya di Dokploy, lalu di server:

```bash
docker volume ls | grep portofolio-data          # pastikan nama volumenya
docker run --rm -v portofolio-data:/data -v /root:/masuk:ro alpine sh -c "rm -f /data/portofolio.db-wal /data/portofolio.db-shm && cp /masuk/portofolio.db /data/portofolio.db && chown -R 1000:1000 /data"
```

Nyalakan lagi aplikasinya. Langkah ini **menimpa** isi di server, jadi hanya untuk pengisian pertama. Setelah situs tayang, kelola isinya langsung dari dashboard. Akun admin ikut tersalin; untuk menggantinya jalankan `npm run admin:create` di terminal container.

### Cadangan

`npm run db:export` di terminal container membuat salinan utuh di `/data/export/` walaupun situs sedang menyala. Simpan salinannya di luar server. Filenya bisa dibuka dengan DB Browser for SQLite. CV tidak ikut di dalamnya; simpan juga PDF aslinya.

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
    db/                     Skema Drizzle & client SQLite
    queries/public/         Query halaman publik per domain (landing, projects, credentials)
    queries/admin/          Query dashboard per domain (dashboard, shell, projects, content, media)
    api/                    Aplikasi Hono: app.ts (daftar route), routes/*, helpers.ts
    auth.ts cache.ts cloudinary.ts cloudinary-sign.ts markdown.ts media.ts password.ts
  lib/                      Kode bersama browser & server: constants, validation (Zod), paths, slug, youtube, format
  styles/
    public.css              Entry gaya situs publik (meng-import file di bawah sesuai urutan)
    tokens.css base.css     Token tema terang/gelap & gaya dasar
    layout/ components/ sections/   Satu file CSS per komponen/section
    admin.css               Entry gaya dashboard (meng-import admin/*.css)
server.mjs                  Server produksi: file statis, kompresi, halaman Astro
Dockerfile                  Image untuk Dokploy
scripts/                    lib/database.mjs (lokasi & migrasi), export-database.ts, seed.ts (+ legacy-data/ dari versi Next.js), upload-images.ts, create-admin.ts, setup-cloudinary.ts, dummy-data*.sql
drizzle/                    Migrasi SQL hasil drizzle-kit + seed.sql
public/                     Aset statis (favicon, foto sumber sebelum diunggah ke Cloudinary)
```

Konvensi:

- Konstanta domain (status, jenis tautan, ukuran halaman, dll.) hanya didefinisikan di `src/lib/constants.ts`.
- URL daftar dibentuk lewat `listPath()` di `src/lib/paths.ts`, jangan ditulis manual.
- Komponen interaktif React (island) memakai `.tsx`; komponen statis memakai `.astro`.

CV (PDF) diunggah di dashboard, menu Profil. Filenya ada di folder `cv` di samping database (`/data/cv` di server), dan alamatnya `/cv/<Nama>-CV.pdf`. Tautan lama selalu memberi CV terbaru.
