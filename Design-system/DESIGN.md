---
name: Monochrome Data Portfolio
version: 2.0
updated: 2026-12-12
colors:
  bg: '#111316'
  surface: '#1B1E23'
  surface-raised: '#171B20'
  surface-muted: '#292E35'
  border: '#30353C'
  border-strong: '#363C45'
  text: '#F1F2F3'
  text-muted: '#A4ABB4'
  text-subtle: '#8F96A0'
  eyebrow: '#B9C0C8'
  accent: '#D9DDE2'
  action: '#F1F2F3'
  action-hover: '#D4D8DD'
  on-action: '#101215'
  success: '#4CC38A'
  warning: '#F0B429'
  danger: '#FF7B72'
  focus: '#D9DDE2'
typography:
  display-hero: { fontFamily: Space Grotesk, fontSize: 'clamp(58px, 10vw, 150px)', fontWeight: '700', lineHeight: '0.9', letterSpacing: -0.05em }
  headline-section: { fontFamily: Space Grotesk, fontSize: 36px, fontSize-mobile: 31px, fontWeight: '700', lineHeight: '1.1', letterSpacing: -0.045em }
  headline-card: { fontFamily: Space Grotesk, fontSize: 21px, fontWeight: '600', lineHeight: '1.25', letterSpacing: -0.02em }
  body-md: { fontFamily: DM Sans, fontSize: 15px, fontWeight: '400', lineHeight: '1.65' }
  body-sm: { fontFamily: DM Sans, fontSize: 13px-14px, fontWeight: '400', lineHeight: '1.6' }
  label: { fontFamily: DM Sans, fontSize: 12px, fontWeight: '700' }
  eyebrow: { fontFamily: Space Grotesk, fontSize: 11px, fontWeight: '700', letterSpacing: 0.12em, textTransform: uppercase }
  overline: { fontFamily: Space Grotesk, fontSize: 10px, fontWeight: '600', letterSpacing: 0.12em, textTransform: uppercase }
rounded:
  sm: 12px
  md: 16px
  lg: 22px
  xl: 24px
  2xl: 28px
  full: 999px
spacing:
  container: 1280px
  container-gutter: 24px
  container-gutter-mobile: 16px
  section-y: 96px-128px
  section-y-mobile: 64px-100px
  space: [4px, 8px, 12px, 16px, 24px, 32px, 44px, 64px]
breakpoints:
  lg: 1050px
  md: 760px
  sm: 600px
  xs: 400px
---

# Sistem Desain — Portofolio Rizki (v2)

v2 mendokumentasikan tampilan yang **sudah diimplementasikan** di kode (tema gelap monokrom), lalu menambahkan komponen untuk dashboard admin. Palet biru terang di v1 (`archive/DESIGN-v1.md`) dan `screen.png` tidak dipakai lagi. Sumber kebenaran tampilan adalah `src/styles/tokens.css`.

> **Landing v2.1 (Januari 2027).** Bagian yang membahas hero, marquee teknologi, dan Work Gallery di bawah sudah diganti oleh aturan ini:
>
> - Urutan: Hero → About → Work Gallery → Skills & Experience → Contact. Satu gradasi dan satu grid kotak-kotak 40 px untuk semua halaman publik (`styles/layout/site.css`); section tidak punya latar sendiri.
> - **Hero:** nama lengkap berjalan di belakang foto, logo teknologi mengorbit foto, sapaan, dan satu tombol. Jabatan tidak ditampilkan. Foto sebaiknya setengah badan berlatar transparan.
> - **Zoom masuk Work Gallery:** gambar tengah mendekat dan tetangganya keluar dari baliknya saat section naik ke layar. Mengikuti scroll biasa (CSS scroll-driven), tidak menahan halaman.
> - **Pola section** (About, Skills & Experience, Contact): judul di kiri, isi di kanan (`.landing-grid`), dipisah garis tipis. Tanpa eyebrow kapital. Toolkit memakai kartu dengan chip tools berlogo; sertifikat menampilkan gambar aslinya secara utuh, atau lembar mini bila gambarnya belum diunggah. Teks terkecil 14 px (12 px setelah skala desktop).
> - **About:** potret titik dari foto CMS (`AboutPortrait`), foto asli terlihat di lingkaran yang mengikuti kursor.
> - **Experience:** zigzag 3 per baris dari yang terlama sampai sekarang; garis tergambar searah baris, lalu kartu masuk satu per satu. Klik kartu membaliknya jadi kartu detail.
> - **Logo tools:** di beranda monokrom dan berwarna saat di-hover; di halaman lain dan layar sentuh langsung berwarna.
> - **Kursor:** titik + cincin (`lib/cursor.ts`): membungkus logo tools, membesar di tautan, panah di carousel, lensa di potret. Warna per permukaan lewat `--cursor-color`. Mouse saja; reduced motion memakai kursor bawaan.
> - **Kartu:** kelas `.spotlight` memberi cahaya warna di sekitar kursor.
> - **Jarak:** section memakai `--section-y`, kontainer `--container` 1280 px.
> - **Contact:** tanpa panel dan slogan; alamat email jadi elemen terbesar, kanal lain berupa daftar teks, dan jam setempat berjalan langsung. **Footer:** satu baris ringkas.
> - **Skala UI:** px di CSS ditulis untuk ukuran 100%, lalu diubah menjadi rem oleh `src/styles/px-to-rem.mjs`. Di desktop (≥1024px dengan mouse) `html { font-size: 80% }` di `base.css` mengecilkan semuanya sekaligus; ponsel dan tablet sentuh tetap 100%. Teks sampai 20px mengecil lebih sedikit dan paling kecil 12px. Ukuran piksel di JS dikalikan `uiScale()`. Container 1280px (1024px di desktop).
> - **Navbar:** kaca pembias di Chromium (`GlassFilter`, satu pembiasan saja supaya ringan saat digulir), blur di browser lain dan di layar ≤760px.
> - **Judul:** `data-type-in` memunculkan huruf dari kiri ke kanan.
> - **Teks:** Space Grotesk untuk judul, DM Sans untuk sisanya; skala `--text-sm/base/card`.
> - **Work Gallery:** satu gambar besar di tengah, dua kecil di samping, teks di bawah. Tidak berganti otomatis. "Hasil utama" tampil hanya bila diisi di CMS.

## 1. Karakter

- **Monokrom gelap dan tenang.** Arang pekat sebagai kanvas, panel sedikit lebih terang, teks hampir putih. Aksen berupa abu terang, bukan warna mencolok, sehingga kontras dan tipografi yang memimpin.
- **Tipografi besar sebagai elemen visual.** Hero memakai nama berukuran sangat besar ("I'M RIZKI") dan watermark "DATA & MACHINE LEARNING".
- **Nuansa data.** Grid tipis di hero, mini-chart SVG di kartu proyek (forecast, sentiment, telemetry), dan marquee logo teknologi.
- **Gerak secukupnya.** Carousel otomatis, marquee, dan navbar yang mengembang saat scroll. Semuanya mati bila `prefers-reduced-motion: reduce`.
- **Admin punya tema sendiri** (`styles/admin/theme.css`), terinspirasi dashboard dokumen Inkwise: memenuhi layar tanpa bingkai, panel abu muda berisi kartu putih, aksen biru-ungu, huruf Outfit. Tokennya menimpa token situs hanya di dalam `.admin-body`, jadi situs publik tidak terpengaruh. Ada mode terang dan gelap.

## 2. Warna

| Token CSS | Nilai | Pemakaian | Kontras |
| --- | --- | --- | --- |
| `--bg` | `#111316` | Kanvas halaman | — |
| `--surface` | `#1B1E23` | Panel, kartu, input admin | — |
| `--surface-raised` | `#171B20` | Area pratinjau di dalam kartu, baris tabel bergaris | — |
| `--surface-muted` | `#292E35` | Tombol sekunder, chip, hover baris | — |
| `--border` | `#30353C` | Garis panel/kartu/input | — |
| `--border-strong` | `#363C45` | Border hover, pemisah tabel | — |
| `--text` | `#F1F2F3` | Teks utama | 16.6:1 di `--bg` |
| `--text-muted` | `#A4ABB4` | Deskripsi, metadata | 7.2:1 di `--surface` |
| `--text-subtle` | `#8F96A0` | Placeholder, keterangan kecil | 5.6:1 di `--surface` |
| `--eyebrow` | `#B9C0C8` | Eyebrow/overline seksi | 10.1:1 di `--bg` |
| `--accent` | `#D9DDE2` | Status dot, indikator aktif, outline fokus | 12.3:1 di `--surface` |
| `--action` / `--action-hover` | `#F1F2F3` / `#D4D8DD` | Latar tombol utama | teks `--on-action` 16.7:1 |
| `--on-action` | `#101215` | Teks di tombol utama | — |
| `--success` | `#4CC38A` | Badge *Published*, toast sukses (khusus admin) | 7.5:1 di `--surface` |
| `--warning` | `#F0B429` | Badge *Draft* | 9.0:1 di `--surface` |
| `--danger` | `#FF7B72` | Error form, tombol hapus | 6.6:1 di `--surface` |

Aturan:

- Warna status (`success`, `warning`, `danger`) **hanya dipakai di admin** dan pesan error. Situs publik tetap monokrom penuh.
- Status tidak boleh dibedakan hanya dengan warna. Selalu sertakan teks ("Draft", "Published").
- Mini-chart di kartu proyek memakai `--accent` untuk garis utama dan `--text-subtle` untuk garis pembanding/putus-putus. Nilai biru lama (`#006097`, `#a7bdc9`) di `project-preview` diganti ke token ini.
- Bayangan panel: `0 14px 36px rgba(0,0,0,.18)`. Tidak memakai bayangan berwarna.

## 3. Tipografi

- **Space Grotesk:** judul (h1–h4), nama hero, eyebrow/overline, angka metrik, dan brand navbar.
- **DM Sans:** isi, tombol, label form, dan tabel admin.
- Self-host lewat `@fontsource/space-grotesk` (400–700) dan `@fontsource/dm-sans` (400–700) dengan `font-display: swap`. Ini menggantikan `@import` Google Fonts.
- Satu `h1` per halaman. Di landing, `h1` adalah teks peran di hero ("DATA ANALYST & ML PRACTITIONER"), sama seperti implementasi sekarang.
- Ukuran judul besar memakai `clamp()` (lihat front-matter). Tracking negatif −0.02 sampai −0.05em untuk ukuran besar.
- Eyebrow selalu kapital, 11 px, tracking 0.12em, contohnya `SELECTED WORK`, `THE PERSON BEHIND THE WORK`, `LET'S CONNECT`.
- Lebar baca maksimum untuk teks panjang (case study): `72ch`.

## 4. Tata letak

- `.container`: `min(100% - 48px, 1280px)`. Di ≤ 700 px menjadi `min(100% - 32px, 540px)`.
- Jarak antarseksi 96–128 px di desktop dan 64–100 px di mobile. `scroll-margin-top: 100px` untuk anchor.
- Breakpoint baku (menyatukan sembilan breakpoint yang sekarang tersebar): **1050 · 760 · 600 · 400 px**. Komponen baru hanya memakai empat nilai ini.
- **Hero (desktop):** marquee teknologi vertikal (rail kiri), nama besar + intro (kiri), foto (tengah), sosial + peran (kanan). **Mobile:** marquee horizontal di atas, lalu nama → foto → sosial → peran secara vertikal.
- **Work Gallery:** carousel 3D (aktif, kiri/kanan, jauh) + panel detail proyek aktif di bawahnya.
- **`/projects`:** grid kartu 3 kolom (≥ 1050), 2 kolom (≥ 700), 1 kolom di bawahnya.
- **Detail proyek:** kolom baca 720–800 px. Urutan: tombol kembali → eyebrow kategori → judul → chip teknologi → tombol tautan → ringkasan (problem/kontribusi/pendekatan dalam 3 kartu kecil) → video → case study → galeri.
- **Admin:** setinggi layar penuh (100dvh) tanpa bingkai, jarak tepi, atau sudut membulat; hanya isi kanan yang bergulir. Sidebar 248 px bisa diciutkan jadi 76 px (ikon + nama saat ditunjuk), pilihannya diingat; di bawah 1180 px mulai ciut, di ≤ 680 px menjadi laci. Isi maks 1280 px dan tata letaknya mengikuti lebar wadah (`@container konten`), bukan lebar layar.

## 5. Bentuk dan elevasi

| Elemen | Radius |
| --- | --- |
| Panel besar, kartu proyek, panel About/Contact | 24 px (`--radius-xl`) |
| Slide gallery, foto | 22–28 px |
| Area pratinjau, sub-kartu, input admin, dropzone | 12–16 px |
| Navbar, tombol, chip, badge, ikon sosial | 999 px |

- Hover kartu: `translateY(-4px)`, 200 ms `cubic-bezier(.16,1,.3,1)`, border menjadi `--border-strong`.
- Navbar (Dynamic Island): kapsul melayang di atas, latar gelap semi-transparan dengan `backdrop-filter: blur(16px)`. Mengembang setelah scroll > 80 px.

## 6. Komponen publik

1. **Dynamic Island (navbar).** Brand `short_name` · Home · Work Gallery · About · Contact · tombol **Hire Me ↗** (membuka email dengan subjek terisi; tanpa email di CMS, menuju Contact). Tautan aktif diberi `aria-current="location"`. Di halaman selain landing, tautan menuju `/#<anchor>`.
2. **Hero.** Grid latar, watermark, nama, intro, foto (dari `profile.photo_media_id`), daftar sosial (ikon bulat 44 px + label + detail). Item yang URL-nya kosong tampil redup dengan `aria-label` "…: tautan belum tersedia".
3. **Marquee teknologi.** Logo teknologi berwarna. Melambat saat di-hover dan tooltip menampilkan nama. Berhenti total bila reduced motion.
4. **Kartu proyek.** Chip teknologi → judul → `problem` → pratinjau (`forecast · sentiment · telemetry` berupa SVG/CSS, atau `image` berupa thumbnail 16:10 dengan `width/height` dari tabel `media`) → tautan **View Project →**.
5. **Chip.** Kapsul tinggi 28 px, latar `--surface-muted`, teks `--text-muted`, 12 px. Chip filter di `/projects` memiliki state terpilih (latar `--action`, teks `--on-action`).
6. **Tombol tautan proyek** (baru). Kapsul sekunder dengan ikon per tipe: `repo` (GitHub), `demo` (↗), `video` (▶), `paper` (dokumen), `slides`, `other`. Urutan mengikuti `sort_order`.
7. **YouTube lite embed** (baru). Rasio 16:9, radius 16 px, sampul HD `maxresdefault.jpg` (cadangan `hqdefault.jpg`) + tombol play bulat 64 px di tengah dengan `aria-label="Putar video: <label>"`. Diklik, diganti iframe `youtube-nocookie.com/embed/<id>?autoplay=1`.
8. **Galeri proyek** (baru). Grid 2 kolom, gambar dengan caption `--text-muted` 13 px. Klik membuka gambar penuh (dialog native `<dialog>`).
9. **Tombol.** Utama: latar `--action`, teks `--on-action`, tinggi 45 px, 12 px bold. Sekunder: latar `--surface-muted`, teks `--text`. Target sentuh minimal 44×44 px.
10. **Daftar kredensial.** Baris: judul, penerbit · tahun, tautan **Detail →** (bila ada `summary`) dan **Verifikasi ↗** (bila ada `credential_url`).
11. **Fokus.** `outline: 2px solid var(--focus); outline-offset: 3px` pada semua elemen interaktif.

## 7. Komponen admin

| Komponen | Spesifikasi |
| --- | --- |
| **AdminShell** | Sidebar: brand, menu (Dashboard, Proyek, Sertifikasi, Profil, Sosial, Timeline, Teknologi, Skill), di bawahnya email admin + "Lihat situs ↗". Topbar: judul halaman + aksi utama di kanan |
| **Kartu statistik** | Panel 16 px, angka Space Grotesk 32 px, label overline. Isi: Published, Draft, Total kredensial, Terakhir diubah |
| **Tabel data** | Panel `--panel` radius 20 px, baris 62 px dengan garis putus-putus tipis, sorotan putih membulat. Kolom pertama bisa diklik untuk mengubah. Urutan selalu sama dengan situs dan bisa diseret; saat dicari/disaring pegangannya hilang. Tindakan lain di menu "⋯". Di wadah ≤ 640 px tiap baris menjadi kartu, dan di layar sentuh urutan diubah lewat Naikkan/Turunkan |
| **Pencarian** | Kotak di bar atas, Ctrl+K dari mana saja. Mencari semua isi; hasil membuka form atau panel (`?ubah=<id>`) |
| **Ringkasan** | Sapaan menurut jam Jakarta, empat proyek terakhir diubah, enam proyek teratas di situs, hal yang perlu dilengkapi, dan setengah lingkaran status proyek. Semua dari data asli |
| **Tumpukan logo** | Tiga logo teknologi pertama dalam lingkaran bertumpuk, sisanya "+n" |
| **Status** | Label 26 px radius 8 px berlatar warna muda: Tayang (`--live`), Draf (`--draft`). Kontras teks ≥ 4,5:1 di kedua mode |
| **Input / textarea / select** | Tinggi 42 px (46 px di layar sentuh), latar `--surface` di atas panel, radius 11 px. Label 15 px di atas, tulisan "opsional" untuk yang boleh kosong, teks bantu 14 px. Error di bawah isian dengan ikon; saat simpan gagal, layar digulir ke error pertama |
| **Alamat halaman** | Satu baris teks `/projects/…` yang mengikuti judul, terbuka jadi isian saat "Ubah" ditekan. Ada peringatan bila halamannya sudah tayang |
| **Editor Markdown** | Tombol Judul, Tebal, Daftar, Tautan + pilihan Tulis / Pratinjau. Pratinjau memakai CSS case study publik |
| **Pemilih logo** | Cari logo berdasarkan nama di beberapa koleksi lewat Iconify (`lib/iconSearch.ts`). Teknologi baru mendapat logo sendiri bila ada yang namanya sama |
| **Panel samping** | `<dialog>` 560 px setinggi layar dari kanan untuk tambah/ubah data pendek. Menutup dengan isian yang belum disimpan meminta konfirmasi |
| **Multi-select teknologi** | Input pencarian + chip terpilih yang bisa dihapus. Item baru bisa dibuat langsung dari input |
| **Link list field** | Baris berulang: select tipe · label · URL · tombol hapus · drag handle. Untuk `video`, thumbnail YouTube muncul setelah URL valid |
| **Media upload / dropzone** | Kotak putus-putus dengan progres, lalu pratinjau + Ganti/Hapus. Gambar lama baru dihapus setelah form disimpan. Nonaktif dengan penjelasan bila Cloudinary belum diatur. Menolak selain JPG/PNG/WebP atau > 5 MB |
| **Halaman login** | Panel di tengah layar, lebar maks 360 px: judul, email, password, tombol "Masuk" |
| **Yang tampil di kartu** | Empat kartu radio kecil: grafik garis, sentimen, sensor, atau gambar utama |
| **Toggle** | Switch 36×20 px. Di tabel langsung tersimpan |
| **Pemberitahuan** | Tengah atas supaya tidak menutupi tombol Simpan. Sukses hilang setelah 3,5 detik, galat 8 detik, `role="status"` |
| **Dialog konfirmasi** | `<dialog>` native: judul pertanyaan, akibatnya, tombol Batal dan tindakan (latar `--danger`) |
| **Keadaan kosong** | Satu kalimat + tombol tambah |
| **Bar simpan** | Menempel di bawah form: status tersimpan, tautan ke situs/pratinjau, dan satu tombol Simpan (Ctrl+S). Status tayang dipilih di panel kanan, jadi menyimpan tidak pernah mengubahnya diam-diam |

## 8. Gerak

| Gerak | Durasi | Easing |
| --- | --- | --- |
| Hover kartu/tombol | 180–200 ms | `cubic-bezier(.16,1,.3,1)` |
| Perpindahan slide gallery | 500 ms | sama |
| Navbar mengembang | 300 ms | sama |
| Auto-advance gallery | setiap 5 s, pause saat hover/fokus/drag | — |
| Toast masuk | 350 ms | `cubic-bezier(.16,1,.3,1)` |
| Admin: isi halaman muncul bertahap | 550 ms, jeda 35–60 ms | sama |
| Admin: sidebar melebar, panel samping masuk | 400 ms | sama |
| Admin: busur dan angka status | 900 ms, sekali saat dibuka | sama |

Semua transisi dan animasi dimatikan di `@media (prefers-reduced-motion: reduce)`.

## 9. Token CSS (`src/styles/tokens.css`)

```css
:root {
  --bg: #111316;
  --surface: #1b1e23;
  --surface-raised: #171b20;
  --surface-muted: #292e35;
  --border: #30353c;
  --border-strong: #363c45;
  --text: #f1f2f3;
  --text-muted: #a4abb4;
  --text-subtle: #8f96a0;
  --eyebrow: #b9c0c8;
  --accent: #d9dde2;
  --action: #f1f2f3;
  --action-hover: #d4d8dd;
  --on-action: #101215;
  --success: #4cc38a;
  --warning: #f0b429;
  --danger: #ff7b72;
  --focus: var(--accent);

  --font-display: 'Space Grotesk', system-ui, sans-serif;
  --font-body: 'DM Sans', system-ui, sans-serif;
  --font-mono: ui-monospace, 'SFMono-Regular', Menlo, monospace;

  --radius-sm: 12px;
  --radius-md: 16px;
  --radius-lg: 22px;
  --radius-xl: 24px;
  --radius-2xl: 28px;
  --radius-full: 999px;

  --shadow-panel: 0 14px 36px rgba(0, 0, 0, .18);
  --ease-out-expo: cubic-bezier(.16, 1, .3, 1);
  --container: 1280px;
}
```

Pemetaan dari nama variabel lama: `--blue → --accent`, `--action-blue → --action`, `--action-blue-hover → --action-hover`, `--pale → --surface-muted`, `--border-blue → --border-strong`, `--muted → --text-muted`.

## 10. Konten dan aksesibilitas

- Label UI publik campuran Inggris (navigasi, eyebrow) dan Indonesia (isi), seperti implementasi sekarang. UI admin seluruhnya berbahasa Indonesia.
- Semua gambar dari CMS punya `alt` otomatis: nama pemilik untuk foto profil, judul proyek untuk gambar utama, keterangan atau judul proyek untuk galeri. Tidak ada isian khusus di admin.
- Tautan eksternal: `target="_blank" rel="noopener noreferrer"` + ikon ↗.
- Kartu yang bisa diklik tetap punya satu tautan teks eksplisit ("View Project →"), bukan seluruh kartu sebagai satu `<a>` tanpa teks.
- Uji manual di lebar 320, 375, 768, 1440 px dan navigasi penuh dengan keyboard, di publik maupun admin.
