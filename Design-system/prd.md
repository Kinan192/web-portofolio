# PRD — Portfolio Muhammad Rizki Ananda (Fase 2: Astro + CMS Admin)

Status: rancangan fase 2 · Pembaruan: 12 Desember 2026
Menggantikan: PRD MVP 28 September 2026 (arsip di `archive/prd-v1.md`)

## 1. Ringkasan

Portofolio Rizki sudah punya desain dan konten MVP yang berjalan sebagai situs statis Next.js. Fase 2 punya dua tujuan:

1. **Migrasi frontend dari Next.js ke Astro.** Tampilan dan perilaku yang sudah ada tetap dipertahankan.
2. **Menambahkan CMS admin buatan sendiri.** Proyek, sertifikasi, profil, dan tautan sosial bisa ditambah dan diubah kapan saja tanpa menyentuh kode atau deploy ulang.

Semuanya berjalan di **paket gratis tanpa kartu kredit**: Cloudflare Workers + D1 untuk situs dan database, Cloudinary (paket Free) untuk gambar, Cloudflare Access atau login buatan sendiri untuk admin. Layanan yang menagih otomatis saat melewati kuota (misalnya R2) sengaja tidak dipakai.

Sasaran pengguna tidak berubah: recruiter/hiring manager di bidang data, reviewer teknis, dan calon kolaborator. Ada satu pengguna baru: **Rizki sebagai admin**.

## 2. Tujuan dan batasan

**Tujuan fase 2**

- Menambah dan mengubah proyek, termasuk tautan GitHub, demo, dan video presentasi YouTube, dari dashboard admin. Perubahan tampil di situs dalam ≤ 5 menit tanpa build ulang.
- Semua konten yang sekarang ada di `src/data/*.ts` pindah ke database dan bisa dikelola dari admin.
- Tampilan publik setara dengan versi Next.js saat ini (lihat `DESIGN.md`).
- Biaya hosting Rp0 dan tidak ada layanan yang bisa menagih otomatis. Kalau kuota gratis habis, layanan berhenti sementara, tidak ditagih.
- Kinerja tetap baik: JavaScript hanya dikirim untuk komponen interaktif.

**Bukan tujuan fase 2**

- Akun pengunjung, komentar, atau multi-admin dengan peran berbeda.
- Blog/artikel. Kandidat fase 3; skema dibuat agar mudah ditambah.
- Form kontak dengan backend. Kandidat fase 3; kontak tetap lewat email/LinkedIn.
- Multi-bahasa, analitik kustom, editor WYSIWYG kaya fitur.

## 3. Pengguna dan tugas utama

| Pengguna | Kebutuhan | Jalur tercepat |
| --- | --- | --- |
| Recruiter data | Paham identitas dan bukti kemampuan | Home → Work Gallery → About/Contact |
| Reviewer teknis | Lihat metode, kontribusi, repo, demo, video | Work Gallery → `/projects/[slug]` → repo/demo/video |
| Calon kolaborator | Pahami profil dan cara menghubungi | About → Contact |
| **Admin (Rizki)** | Menambah proyek baru dan merapikan konten dengan cepat | `/admin` → Proyek → Tambah → Publish |

## 4. Sitemap

### Publik

| Route | Fungsi | Sumber data |
| --- | --- | --- |
| `/` | Landing: Home, Work Gallery, About, Contact | `profile`, `social_links`, `projects` (featured), `timeline_entries`, `technologies`, `credentials` (jumlah) |
| `/projects` | Semua proyek yang dipublikasikan, filter per teknologi | `projects`, `technologies` |
| `/projects/[slug]` | Case study proyek | `projects`, `project_links`, `project_media` |
| `/certifications` | Daftar kredensial | `credentials` |
| `/certifications/[slug]` | Detail kredensial (hanya yang punya ringkasan) | `credentials` |
| `/404` | Halaman tidak ditemukan | statis |

Navbar publik tetap **Home · Work Gallery · About · Contact** + tombol **Hire Me**.

### Admin (dilindungi Cloudflare Access)

| Route | Fungsi |
| --- | --- |
| `/admin` | Dashboard ringkas: jumlah proyek per status, item terakhir diubah, pintasan "Tambah proyek" |
| `/admin/projects` | Tabel proyek: cari, filter status, ubah urutan, toggle featured |
| `/admin/projects/new`, `/admin/projects/[id]` | Form proyek: info utama, case study, tautan, media, teknologi, status |
| `/admin/credentials` (+ form) | CRUD sertifikasi |
| `/admin/profile` | Identitas, teks hero/about/contact, foto, CV |
| `/admin/socials` | Tautan sosial (GitHub, LinkedIn, email, YouTube, dll.) |
| `/admin/timeline` | Perjalanan/milestone |
| `/admin/technologies` | Master teknologi: nama, ikon devicon, tampil di marquee atau tidak |
| `/admin/skills` | Keahlian beserta detailnya |

## 5. Kebutuhan fungsional

### Publik (mempertahankan perilaku MVP)

- **FR-01** Navigasi anchor, active state Dynamic Island, dan scroll offset bekerja seperti versi Next.js.
- **FR-02** Hero menampilkan nama, foto, intro, peran, tautan sosial, dan marquee teknologi dari database. Tautan sosial yang kosong tampil sebagai "belum tersedia" dan tidak bisa diklik.
- **FR-03** Work Gallery menampilkan proyek `published` + `is_featured`, diurutkan menurut `sort_order`. Carousel otomatis, swipe, dan keyboard tetap berfungsi, dan reduced motion dihormati.
- **FR-04** Halaman detail proyek menampilkan judul, kategori, masalah, kontribusi, pendekatan, case study (Markdown), teknologi, galeri, dan tombol tautan. Tombol hanya muncul bila URL tersedia.
- **FR-05** Tautan bertipe `video` dengan URL YouTube ditampilkan sebagai *lite embed*: thumbnail statis dulu, iframe `youtube-nocookie.com` baru dimuat setelah diklik.
- **FR-06** Proyek berstatus `draft` atau `archived` tidak tampil di halaman publik mana pun. Membuka slug-nya langsung menghasilkan 404.
- **FR-07** Sertifikasi tanpa ringkasan tetap tampil di daftar, tapi tanpa halaman detail. Tombol "Verifikasi kredensial" hanya muncul bila `credential_url` ada.
- **FR-08** CV dapat diunduh dari About/Contact bila `profile.cv_url` terisi. Default: file statis `/Muhammad-Rizki-Ananda-CV.pdf` di `public/`.
- **FR-09** Meta title, description, Open Graph, dan canonical diambil dari data. Setiap proyek punya metadata unik.

### Admin

- **FR-A01** Semua route `/admin/*` dan `/api/admin/*` hanya bisa diakses setelah login Cloudflare Access dengan email yang diizinkan. Server juga memverifikasi JWT Access di setiap request admin.
- **FR-A02** CRUD proyek dengan validasi: judul dan slug wajib, slug unik dan otomatis dari judul (bisa diedit), URL harus valid `https://`.
- **FR-A03** Field proyek: judul, slug, kategori, ringkasan masalah, kontribusi, pendekatan, case study (Markdown dengan pratinjau), jenis pratinjau kartu (`forecast | sentiment | telemetry | image`), thumbnail, teknologi (multi-pilih), status, featured.
- **FR-A04** Tautan proyek bisa ditambah atau dihapus secara bebas: tipe `repo | demo | video | paper | slides | other`, label, dan URL. Untuk `video`, ID YouTube divalidasi dan dipratinjau.
- **FR-A05** Upload gambar (thumbnail, galeri, foto profil) langsung dari browser ke Cloudinary dengan *signed upload* (signature dibuat API admin). Gambar ditampilkan otomatis dalam format dan ukuran optimal (`f_auto,q_auto,w_…`). Batas: gambar 5 MB, format JPG/PNG/WebP. CV tetap file statis di `public/` (ganti file + deploy), karena akun gratis Cloudinary secara default memblokir pengiriman PDF.
- **FR-A06** Urutan proyek, timeline, skill, dan tautan sosial bisa diubah (naik/turun atau drag).
- **FR-A07** Status proyek: `draft → published → archived`. Waktu publikasi pertama disimpan.
- **FR-A08** Setiap simpan menampilkan notifikasi sukses/gagal dan membersihkan cache halaman publik yang terkait.
- **FR-A09** Menghapus proyek atau kredensial meminta konfirmasi. Gambarnya di Cloudinary ikut dihapus.
- **FR-A10** Tombol "Lihat di situs" membuka halaman publik item tersebut. Untuk draft, tersedia "Pratinjau" di dalam admin.

## 6. Kebutuhan kualitas dan penerimaan

| Area | Kriteria penerimaan |
| --- | --- |
| Paritas visual | Halaman publik Astro identik dengan versi Next.js pada lebar 320, 375, 768, dan 1440 px (bandingkan screenshot) |
| Konten | Tidak ada Lorem Ipsum, link `#` palsu, angka tanpa bukti, atau sertifikat rencana yang tampil sebagai selesai. Proyek "Demo Project" diganti atau di-draft sebelum rilis |
| Kinerja | Halaman publik mengirim JS hanya untuk Dynamic Island, Work Gallery, dan marquee. Target Lighthouse mobile ≥ 90 untuk keempat kategori |
| Free tier | Satu render halaman publik memakai ≤ 10 query D1 (batas paket gratis 50 per invocation). Halaman publik di-cache di edge, sehingga request ke Worker jauh di bawah 100.000/hari |
| Keamanan | `/admin` dan `/api/admin` menolak request tanpa JWT Access yang valid (uji dengan curl tanpa cookie, hasilnya 403). Input di-escape. Markdown di-sanitasi |
| Aksesibilitas | Navigasi keyboard di publik dan admin, fokus terlihat, label form jelas, reduced motion dihormati |
| Data | Backup: Time Travel D1 aktif (7 hari di paket gratis). Ditambah `wrangler d1 export` manual sebelum migrasi skema |
| Build | `astro build` dan `wrangler deploy` berhasil tanpa langkah manual lain. Migrasi D1 tercatat di repo |

## 7. Tahapan pengerjaan

| Tahap | Isi | Selesai bila |
| --- | --- | --- |
| **0. Persiapan** | Buat project Astro baru di branch `astro`, akun Cloudflare, D1, akun Cloudinary (Free), dan aplikasi Access (atau login sendiri) | `wrangler dev` jalan dengan D1 lokal |
| **1. Migrasi tampilan** | Port layout, CSS, dan komponen ke Astro, masih memakai data `.ts` lama | Paritas visual tercapai |
| **2. Database** | Skema Drizzle, migrasi, seed dari `src/data/*.ts`, halaman publik membaca D1 | Semua halaman publik tampil dari D1 |
| **3. Admin inti** | Auth Access, CRUD proyek + tautan + upload, purge cache | Bisa menambah proyek baru dengan video YouTube end-to-end |
| **4. Admin pelengkap** | Kredensial, profil, sosial, timeline, teknologi, skill | `src/data/` tidak lagi dipakai |
| **5. Rilis** | Bersihkan konten dummy, audit Lighthouse, domain, hapus kode Next.js | Situs produksi di domain final |

## 8. Risiko dan mitigasi

| Risiko | Mitigasi |
| --- | --- |
| Batas CPU 10 ms/request di paket gratis | Render ringan, query sederhana, cache edge. Waktu menunggu D1/Cloudinary (I/O) tidak dihitung sebagai CPU |
| Cache API tidak bekerja di subdomain `*.workers.dev` | Pakai domain kustom untuk produksi. Di `workers.dev` situs tetap jalan, hanya tanpa cache |
| Lupa mengunci admin | Access diatur sebelum route admin pertama di-deploy. Middleware menolak bila header JWT tidak ada |
| Data hilang | Time Travel D1, export berkala, migrasi lewat file SQL yang di-commit |
| Kuota bulanan Cloudinary Free habis | Ukuran tampilan gambar dibatasi ke beberapa lebar saja (cache transformasi dipakai ulang), gambar besar diperkecil saat upload (`eager`), dan pemakaian dipantau di dashboard Cloudinary |
| Pendaftaran Cloudflare Access meminta kartu | Pakai login buatan sendiri (lihat `architecture.md` §7b). Tetap gratis |

## 9. Setelah fase 2

Blog/catatan teknis, form kontak tersimpan ke D1 (dengan Turnstile), analitik ramah privasi (Cloudflare Web Analytics), dan bahasa Inggris.

Dokumen terkait: `architecture.md` (keputusan teknis), `schema.md` (database), dan `DESIGN.md` (sistem desain).
