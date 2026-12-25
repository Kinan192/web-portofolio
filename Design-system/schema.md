# Skema Database (Cloudflare D1 + Drizzle)

Status: rancangan fase 2 · Pembaruan: 12 Desember 2026

## 1. Prinsip

- **SQLite (D1).** Boolean disimpan sebagai `integer` 0/1, waktu sebagai `integer` epoch milidetik (Drizzle `mode: 'timestamp_ms'`), dan enum sebagai `text` yang divalidasi Zod.
- **Konten publik memakai `status`:** `draft | published | archived`. Halaman publik hanya membaca `published`.
- **Urutan tampil disimpan di `sort_order`** (bilangan bulat, kecil = lebih dulu).
- **Gambar disimpan di Cloudinary.** Tabel hanya menyimpan `public_id` dan `version`, bukan URL penuh. URL dibentuk oleh `src/server/cloudinary.ts` sesuai lebar yang dibutuhkan. CV PDF tetap file statis di `public/`.
- **Daftar kecil yang tidak perlu difilter** (tag timeline, skill sertifikat) disimpan sebagai JSON `text`. Relasi yang perlu difilter (teknologi proyek) memakai tabel penghubung.

## 2. Diagram relasi

```text
profile (1 baris)

social_links

technologies ─┬─< project_technologies >─┬─ projects ─┬─< project_links
              │                           │            └─< project_media >── media
              └─ (show_in_marquee)        │
                                          └─ thumbnail_media_id ─► media
credentials
timeline_entries
skills
media  ◄── profile.photo_media_id / about_photo_media_id

sessions, login_attempts   (hanya bila memakai login sendiri)
```

## 3. Tabel

### `profile` (singleton, `id = 1`)

Pengganti `src/data/site.ts`.

| Kolom | Tipe | Catatan |
| --- | --- | --- |
| id | integer PK | selalu 1 |
| name | text NOT NULL | "Muhammad Rizki Ananda" |
| short_name | text NOT NULL | "Rizki Ananda" (brand navbar, footer) |
| hero_name | text NOT NULL | "Rizki" (ditampilkan kapital di hero) |
| role | text NOT NULL | Peran utama |
| intro | text NOT NULL | Kalimat intro hero |
| about_headline | text NOT NULL | |
| about_description | text NOT NULL | |
| contact_description | text NOT NULL | |
| response_note | text | |
| location | text | "Indonesia" |
| timezone_label | text | "WIB / UTC+7" |
| is_available | integer bool, default 1 | Status "Terbuka untuk kolaborasi" |
| photo_media_id | integer → media.id | Foto hero |
| about_photo_media_id | integer → media.id | Foto About |
| cv_url | text, default `'/Muhammad-Rizki-Ananda-CV.pdf'` | File statis di `public/` |
| seo_title, seo_description | text | Metadata default situs |
| updated_at | integer timestamp | |

### `social_links`

| Kolom | Tipe | Catatan |
| --- | --- | --- |
| id | integer PK | |
| platform | text NOT NULL | `github · linkedin · email · youtube · instagram · x · website` |
| label | text NOT NULL | "GitHub" |
| detail | text | "Kode & eksperimen" (subjudul di hero) |
| url | text NOT NULL | `https://…` atau alamat email untuk `email` |
| show_in_hero | integer bool, default 1 | |
| show_in_footer | integer bool, default 1 | |
| sort_order | integer, default 0 | |

Unik: `platform`.

### `technologies`

Master teknologi untuk tag proyek **dan** marquee hero (pengganti `technologies.ts`).

| Kolom | Tipe | Catatan |
| --- | --- | --- |
| id | integer PK | |
| name | text NOT NULL UNIQUE | "TensorFlow" |
| slug | text NOT NULL UNIQUE | "tensorflow" (untuk filter `/projects?tech=`) |
| devicon | text | path devicon, mis. `tensorflow/tensorflow-original.svg` |
| show_in_marquee | integer bool, default 0 | |
| sort_order | integer, default 0 | |

### `projects`

Pengganti `projects.ts`. Nama kolom mengikuti tipe `Project` lama supaya komponen mudah dipindah.

| Kolom | Tipe | Catatan |
| --- | --- | --- |
| id | integer PK | |
| slug | text NOT NULL UNIQUE | URL `/projects/<slug>` |
| title | text NOT NULL | |
| category | text NOT NULL | "Analytics", "Machine Learning", "Product" |
| problem | text NOT NULL | Ringkasan di kartu (≤ 200 karakter) |
| contribution | text | Peran Rizki |
| approach | text | Metode utama |
| case_study_md | text | Isi case study (Markdown) |
| preview_kind | text NOT NULL, default `'forecast'` | `forecast · sentiment · telemetry · image` |
| thumbnail_media_id | integer → media.id | Wajib bila `preview_kind = 'image'` |
| status | text NOT NULL, default `'draft'` | `draft · published · archived` |
| is_featured | integer bool, default 0 | Tampil di Work Gallery landing |
| sort_order | integer, default 0 | |
| published_at | integer timestamp | Diisi saat pertama kali publish |
| created_at, updated_at | integer timestamp NOT NULL | |

Indeks: `(status, is_featured, sort_order)`.

### `project_technologies`

| Kolom | Tipe | Catatan |
| --- | --- | --- |
| project_id | integer → projects.id ON DELETE CASCADE | |
| technology_id | integer → technologies.id ON DELETE CASCADE | |
| sort_order | integer, default 0 | Urutan chip di kartu |

PK: `(project_id, technology_id)`.

### `project_links`

Tautan bebas per proyek: repo, demo, video YouTube, paper, slide.

| Kolom | Tipe | Catatan |
| --- | --- | --- |
| id | integer PK | |
| project_id | integer → projects.id ON DELETE CASCADE | |
| type | text NOT NULL | `repo · demo · video · paper · slides · other` |
| label | text NOT NULL | "Source code", "Video presentasi" |
| url | text NOT NULL | |
| youtube_id | text | Diisi otomatis bila `type = 'video'` dan URL dari YouTube |
| sort_order | integer, default 0 | |

### `media`

| Kolom | Tipe | Catatan |
| --- | --- | --- |
| id | integer PK | |
| public_id | text NOT NULL UNIQUE | ID aset Cloudinary, mis. `portofolio/projects/helia-cover` |
| version | integer NOT NULL | Versi dari respons upload (dipakai di URL agar cache selalu benar) |
| format | text NOT NULL | Format asli: `jpg`, `png`, `webp` |
| bytes | integer NOT NULL | |
| width, height | integer | Untuk gambar (mencegah layout shift) |
| alt | text | Teks alternatif default |
| created_at | integer timestamp NOT NULL | |

### `project_media`

Galeri di halaman detail proyek.

| Kolom | Tipe | Catatan |
| --- | --- | --- |
| project_id | integer → projects.id ON DELETE CASCADE | |
| media_id | integer → media.id ON DELETE CASCADE | |
| caption | text | |
| sort_order | integer, default 0 | |

PK: `(project_id, media_id)`.

### `credentials`

Pengganti `credentials.ts`.

| Kolom | Tipe | Catatan |
| --- | --- | --- |
| id | integer PK | |
| slug | text NOT NULL UNIQUE | |
| title | text NOT NULL | Nama resmi dari bukti sertifikat |
| issuer | text NOT NULL | |
| issued_year | integer NOT NULL | |
| credential_url | text | Tautan verifikasi |
| summary | text | Bila terisi, halaman detail diterbitkan |
| skills | text (JSON array) | `["Neural Networks","TF2"]` |
| status | text NOT NULL, default `'published'` | |
| sort_order | integer, default 0 | |
| created_at, updated_at | integer timestamp NOT NULL | |

### `timeline_entries`

Pengganti `timeline.ts`.

| Kolom | Tipe | Catatan |
| --- | --- | --- |
| id | integer PK | |
| label | text NOT NULL | "Pendidikan", "Pengalaman", "Fokus saat ini" |
| title | text NOT NULL | |
| place | text NOT NULL | |
| description | text | |
| tags | text (JSON array) | |
| sort_order | integer, default 0 | |

### `skills`

Pengganti `skills.ts`.

| Kolom | Tipe | Catatan |
| --- | --- | --- |
| id | integer PK | |
| name | text NOT NULL | "Python" |
| detail | text | "NumPy, SciPy, Pandas" |
| sort_order | integer, default 0 | |

### `sessions` dan `login_attempts` (hanya bila memakai login sendiri)

Dipakai bila Cloudflare Access tidak dipakai (lihat `architecture.md` §7b). Password admin tidak disimpan di database, melainkan di secret `ADMIN_PASSWORD_HASH`.

| Tabel | Kolom |
| --- | --- |
| `sessions` | `id` text PK (token acak 32 byte, disimpan sebagai hash SHA-256), `expires_at` integer timestamp, `created_at` integer timestamp |
| `login_attempts` | `id` integer PK, `ip` text, `success` integer bool, `created_at` integer timestamp. Indeks `(ip, created_at)` |

## 4. Skema Drizzle (`src/server/db/schema.ts`)

```ts
import { sql } from 'drizzle-orm'
import { sqliteTable, text, integer, primaryKey, index, uniqueIndex } from 'drizzle-orm/sqlite-core'

const timestamps = {
  createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull().default(sql`(unixepoch() * 1000)`),
  updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull().default(sql`(unixepoch() * 1000)`),
}
const sortOrder = integer('sort_order').notNull().default(0)

export const STATUS = ['draft', 'published', 'archived'] as const
export const PREVIEW_KINDS = ['forecast', 'sentiment', 'telemetry', 'image'] as const
export const LINK_TYPES = ['repo', 'demo', 'video', 'paper', 'slides', 'other'] as const
export const PLATFORMS = ['github', 'linkedin', 'email', 'youtube', 'instagram', 'x', 'website'] as const

export const media = sqliteTable('media', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  publicId: text('public_id').notNull().unique(),
  version: integer('version').notNull(),
  format: text('format').notNull(),
  bytes: integer('bytes').notNull(),
  width: integer('width'),
  height: integer('height'),
  alt: text('alt'),
  createdAt: timestamps.createdAt,
})

export const profile = sqliteTable('profile', {
  id: integer('id').primaryKey().default(1),
  name: text('name').notNull(),
  shortName: text('short_name').notNull(),
  heroName: text('hero_name').notNull(),
  role: text('role').notNull(),
  intro: text('intro').notNull(),
  aboutHeadline: text('about_headline').notNull(),
  aboutDescription: text('about_description').notNull(),
  contactDescription: text('contact_description').notNull(),
  responseNote: text('response_note'),
  location: text('location'),
  timezoneLabel: text('timezone_label'),
  isAvailable: integer('is_available', { mode: 'boolean' }).notNull().default(true),
  photoMediaId: integer('photo_media_id').references(() => media.id, { onDelete: 'set null' }),
  aboutPhotoMediaId: integer('about_photo_media_id').references(() => media.id, { onDelete: 'set null' }),
  cvUrl: text('cv_url').default('/Muhammad-Rizki-Ananda-CV.pdf'),
  seoTitle: text('seo_title'),
  seoDescription: text('seo_description'),
  updatedAt: timestamps.updatedAt,
})

export const socialLinks = sqliteTable('social_links', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  platform: text('platform', { enum: PLATFORMS }).notNull().unique(),
  label: text('label').notNull(),
  detail: text('detail'),
  url: text('url').notNull(),
  showInHero: integer('show_in_hero', { mode: 'boolean' }).notNull().default(true),
  showInFooter: integer('show_in_footer', { mode: 'boolean' }).notNull().default(true),
  sortOrder,
})

export const technologies = sqliteTable('technologies', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull().unique(),
  slug: text('slug').notNull().unique(),
  devicon: text('devicon'),
  showInMarquee: integer('show_in_marquee', { mode: 'boolean' }).notNull().default(false),
  sortOrder,
})

export const projects = sqliteTable('projects', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  category: text('category').notNull(),
  problem: text('problem').notNull(),
  contribution: text('contribution'),
  approach: text('approach'),
  caseStudyMd: text('case_study_md'),
  previewKind: text('preview_kind', { enum: PREVIEW_KINDS }).notNull().default('forecast'),
  thumbnailMediaId: integer('thumbnail_media_id').references(() => media.id, { onDelete: 'set null' }),
  status: text('status', { enum: STATUS }).notNull().default('draft'),
  isFeatured: integer('is_featured', { mode: 'boolean' }).notNull().default(false),
  sortOrder,
  publishedAt: integer('published_at', { mode: 'timestamp_ms' }),
  ...timestamps,
}, t => [index('projects_listing_idx').on(t.status, t.isFeatured, t.sortOrder)])

export const projectTechnologies = sqliteTable('project_technologies', {
  projectId: integer('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  technologyId: integer('technology_id').notNull().references(() => technologies.id, { onDelete: 'cascade' }),
  sortOrder,
}, t => [primaryKey({ columns: [t.projectId, t.technologyId] })])

export const projectLinks = sqliteTable('project_links', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  projectId: integer('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  type: text('type', { enum: LINK_TYPES }).notNull(),
  label: text('label').notNull(),
  url: text('url').notNull(),
  youtubeId: text('youtube_id'),
  sortOrder,
}, t => [index('project_links_project_idx').on(t.projectId)])

export const projectMedia = sqliteTable('project_media', {
  projectId: integer('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  mediaId: integer('media_id').notNull().references(() => media.id, { onDelete: 'cascade' }),
  caption: text('caption'),
  sortOrder,
}, t => [primaryKey({ columns: [t.projectId, t.mediaId] })])

export const credentials = sqliteTable('credentials', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  issuer: text('issuer').notNull(),
  issuedYear: integer('issued_year').notNull(),
  credentialUrl: text('credential_url'),
  summary: text('summary'),
  skills: text('skills', { mode: 'json' }).$type<string[]>().notNull().default(sql`'[]'`),
  status: text('status', { enum: STATUS }).notNull().default('published'),
  sortOrder,
  ...timestamps,
})

export const timelineEntries = sqliteTable('timeline_entries', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  label: text('label').notNull(),
  title: text('title').notNull(),
  place: text('place').notNull(),
  description: text('description'),
  tags: text('tags', { mode: 'json' }).$type<string[]>().notNull().default(sql`'[]'`),
  sortOrder,
})

export const skills = sqliteTable('skills', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  detail: text('detail'),
  sortOrder,
})

// Hanya bila memakai login sendiri (architecture.md §7b)
export const sessions = sqliteTable('sessions', {
  id: text('id').primaryKey(), // hash SHA-256 dari token cookie
  expiresAt: integer('expires_at', { mode: 'timestamp_ms' }).notNull(),
  createdAt: timestamps.createdAt,
})

export const loginAttempts = sqliteTable('login_attempts', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  ip: text('ip').notNull(),
  success: integer('success', { mode: 'boolean' }).notNull(),
  createdAt: timestamps.createdAt,
}, t => [index('login_attempts_ip_idx').on(t.ip, t.createdAt)])

export type Project = typeof projects.$inferSelect
export type NewProject = typeof projects.$inferInsert
export type ProjectLink = typeof projectLinks.$inferSelect
export type Credential = typeof credentials.$inferSelect
```

Catatan:

- `updated_at` tidak otomatis berubah di SQLite. Isi `updatedAt: new Date()` di setiap `update()` lewat helper di API.
- SQLite di D1 menegakkan foreign key, jadi urutan insert di seed harus mengikuti dependensi: `media → profile/technologies → projects → tabel penghubung`.

## 5. Aturan validasi (Zod, `src/lib/validation.ts`)

| Field | Aturan |
| --- | --- |
| `slug` | `^[a-z0-9]+(?:-[a-z0-9]+)*$`, 3–80 karakter, unik |
| `title` | 3–120 karakter |
| `problem` | 10–200 karakter (muat di kartu) |
| URL tautan | `https://` valid. Untuk `email` cukup format email |
| `video` | Bila host `youtube.com`/`youtu.be`, ekstrak ID 11 karakter ke `youtube_id`. Tolak bila gagal |
| `preview_kind = 'image'` | `thumbnail_media_id` wajib ada |
| `status = 'published'` | `problem` wajib dan minimal 1 teknologi |
| `issued_year` | 2000 sampai tahun berjalan |
| Upload | Gambar JPG/PNG/WebP ≤ 5 MB (diperiksa di browser, dan dibatasi `allowed_formats` saat signed upload) |

## 6. Query utama

| Kebutuhan | Query |
| --- | --- |
| Landing | `db.batch([profile, socialLinks(show_in_hero), technologies(show_in_marquee), projects(published & featured, + teknologi), timelineEntries, skills, count(credentials published)])` |
| `/projects?tech=<slug>` | Proyek `published` join `project_technologies` dan `technologies` di mana `technologies.slug = ?`, urut `sort_order` |
| `/projects/[slug]` | Proyek `published` berdasarkan slug, ditambah `project_links`, `project_media` + `media`, dan teknologi (dalam satu `batch`) |
| Admin list | Semua proyek tanpa filter status, urut `updated_at DESC` |

## 7. Seed awal (dari data lama)

`scripts/seed.ts` membaca `src/data/*.ts` lalu menulis `drizzle/seed.sql`:

| Sumber lama | Tujuan |
| --- | --- |
| `site.ts` | 1 baris `profile`. Socials yang kosong tidak dibuat barisnya |
| `technologies.ts` | `technologies` dengan `show_in_marquee = 1` |
| `projects.ts` → `technologies[]` | `technologies` (yang belum ada ditambahkan dengan `show_in_marquee = 0`) + `project_technologies` |
| `projects.ts` | `projects`. `caseStudy.context` → `case_study_md`. Proyek kategori "Demo Project" → `status = 'draft'`. Tiga proyek utama → `published`, `is_featured = 1` |
| `credentials.ts` | `credentials`. `details.summary` → `summary`, `details.skills` → `skills` |
| `timeline.ts`, `skills.ts` | `timeline_entries`, `skills` |
| `public/images/*.webp` | Diunggah sekali ke Cloudinary (script `scripts/upload-images.ts` atau upload manual di dashboard Cloudinary), lalu `public_id`/`version` dicatat di `media` dan ditautkan ke `profile` |
| CV PDF | Tetap di `public/`. `profile.cv_url` diisi path-nya |

Jalankan: `bunx wrangler d1 execute portofolio-db --local --file drizzle/seed.sql` (ganti `--local` dengan `--remote` untuk produksi).
