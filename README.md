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

```text
src/pages/            Route publik, admin (/admin/*), dan API (/api/[...path].ts → Hono)
src/components/       Komponen .astro dan React island per fitur; admin/ untuk dashboard
src/server/           Skema & client D1, query, API Hono, auth, cache, Cloudinary, Markdown
src/lib/              Validasi Zod bersama, helper slug dan YouTube
src/styles/           tokens.css, base.css, CSS per fitur, admin.css
src/data/, src/types/ Data lama, hanya sumber scripts/seed.ts (hapus setelah seed produksi)
scripts/              seed.ts, upload-images.ts, hash-password.ts
drizzle/              Migrasi SQL hasil drizzle-kit + seed.sql
public/               Aset statis (CV PDF, foto sumber sebelum diunggah ke Cloudinary)
```

CV tetap file statis `public/Muhammad-Rizki-Ananda-CV.pdf`. Untuk mengganti: timpa file lalu deploy. Path-nya disimpan di `profile.cv_url`.
