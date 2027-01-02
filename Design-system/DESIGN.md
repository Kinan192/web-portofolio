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
  container: 1320px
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
> - **Pola section** (About, Skills & Experience, Contact): judul di kiri, isi di kanan (`.landing-grid`), dipisah garis tipis. Tanpa eyebrow kapital. Toolkit memakai kartu dengan chip tools berlogo; sertifikat memakai lembar mini. Teks terkecil 14 px.
> - **About:** potret titik dari foto CMS (`AboutPortrait`), foto asli terlihat di lingkaran yang mengikuti kursor.
> - **Experience:** zigzag 3 per baris dari yang terlama sampai sekarang; garis tergambar searah baris, lalu kartu masuk satu per satu. Klik kartu membaliknya jadi kartu detail.
> - **Logo tools:** monokrom, berwarna saat di-hover; langsung berwarna di layar sentuh.
> - **Kursor:** titik + cincin (`lib/cursor.ts`): membungkus logo tools, membesar di tautan, panah di carousel, lensa di potret. Warna per permukaan lewat `--cursor-color`. Mouse saja; reduced motion memakai kursor bawaan.
> - **Kartu:** kelas `.spotlight` memberi cahaya warna di sekitar kursor.
> - **Jarak:** section memakai `--section-y`, kontainer `--container` 1320 px.
> - **Contact:** tanpa panel dan slogan; alamat email jadi elemen terbesar, kanal lain berupa daftar teks, dan jam setempat berjalan langsung. **Footer:** satu baris ringkas.
> - **Navbar:** kaca pembias di Chromium (`GlassFilter`), blur di browser lain.
> - **Judul:** `data-type-in` memunculkan huruf dari kiri ke kanan.
> - **Teks:** Space Grotesk untuk judul, DM Sans untuk sisanya; skala `--text-sm/base/card`.
> - **Work Gallery:** satu gambar besar di tengah, dua kecil di samping, teks di bawah. Tidak berganti otomatis. "Hasil utama" tampil hanya bila diisi di CMS.

## 1. Karakter

- **Monokrom gelap dan tenang.** Arang pekat sebagai kanvas, panel sedikit lebih terang, teks hampir putih. Aksen berupa abu terang, bukan warna mencolok, sehingga kontras dan tipografi yang memimpin.
- **Tipografi besar sebagai elemen visual.** Hero memakai nama berukuran sangat besar ("I'M RIZKI") dan watermark "DATA & MACHINE LEARNING".
- **Nuansa data.** Grid tipis di hero, mini-chart SVG di kartu proyek (forecast, sentiment, telemetry), dan marquee logo teknologi.
- **Gerak secukupnya.** Carousel otomatis, marquee, dan navbar yang mengembang saat scroll. Semuanya mati bila `prefers-reduced-motion: reduce`.
- **Admin memakai bahasa visual yang sama**, tapi lebih padat dan fungsional: tanpa watermark, grid hero, atau animasi dekoratif.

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
| `--danger` | `#FF7B72` | Error form, tombol hapus, badge *Archived* | 6.6:1 di `--surface` |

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

- `.container`: `min(100% - 48px, 1320px)`. Di ≤ 700 px menjadi `min(100% - 32px, 540px)`.
- Jarak antarseksi 96–128 px di desktop dan 64–100 px di mobile. `scroll-margin-top: 100px` untuk anchor.
- Breakpoint baku (menyatukan sembilan breakpoint yang sekarang tersebar): **1050 · 760 · 600 · 400 px**. Komponen baru hanya memakai empat nilai ini.
- **Hero (desktop):** marquee teknologi vertikal (rail kiri), nama besar + intro (kiri), foto (tengah), sosial + peran (kanan). **Mobile:** marquee horizontal di atas, lalu nama → foto → sosial → peran secara vertikal.
- **Work Gallery:** carousel 3D (aktif, kiri/kanan, jauh) + panel detail proyek aktif di bawahnya.
- **`/projects`:** grid kartu 3 kolom (≥ 1050), 2 kolom (≥ 700), 1 kolom di bawahnya.
- **Detail proyek:** kolom baca 720–800 px. Urutan: tombol kembali → eyebrow kategori → judul → chip teknologi → tombol tautan → ringkasan (problem/kontribusi/pendekatan dalam 3 kartu kecil) → video → case study → galeri.
- **Admin:** sidebar kiri 240 px + konten maks 1100 px. Di < 760 px sidebar menjadi drawer dengan tombol menu.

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

1. **Dynamic Island (navbar).** Brand `short_name` · Home · Work Gallery · About · Contact · tombol **Hire Me ↗**. Tautan aktif diberi `aria-current="location"`. Di halaman selain landing, tautan menuju `/#<anchor>`.
2. **Hero.** Grid latar, watermark, nama, intro, foto (dari `profile.photo_media_id`), daftar sosial (ikon bulat 44 px + label + detail). Item yang URL-nya kosong tampil redup dengan `aria-label` "…: tautan belum tersedia".
3. **Marquee teknologi.** Logo devicon. Melambat saat di-hover dan tooltip menampilkan nama. Berhenti total bila reduced motion.
4. **Kartu proyek.** Chip teknologi → judul → `problem` → pratinjau (`forecast · sentiment · telemetry` berupa SVG/CSS, atau `image` berupa thumbnail 16:10 dengan `width/height` dari tabel `media`) → tautan **View Project →**.
5. **Chip.** Kapsul tinggi 28 px, latar `--surface-muted`, teks `--text-muted`, 12 px. Chip filter di `/projects` memiliki state terpilih (latar `--action`, teks `--on-action`).
6. **Tombol tautan proyek** (baru). Kapsul sekunder dengan ikon per tipe: `repo` (GitHub), `demo` (↗), `video` (▶), `paper` (dokumen), `slides`, `other`. Urutan mengikuti `sort_order`.
7. **YouTube lite embed** (baru). Rasio 16:9, radius 16 px, thumbnail `i.ytimg.com/vi/<id>/hqdefault.jpg` + tombol play bulat 64 px di tengah dengan `aria-label="Putar video: <label>"`. Diklik, diganti iframe `youtube-nocookie.com/embed/<id>?autoplay=1`.
8. **Galeri proyek** (baru). Grid 2 kolom, gambar dengan caption `--text-muted` 13 px. Klik membuka gambar penuh (dialog native `<dialog>`).
9. **Tombol.** Utama: latar `--action`, teks `--on-action`, tinggi 45 px, 12 px bold. Sekunder: latar `--surface-muted`, teks `--text`. Target sentuh minimal 44×44 px.
10. **Daftar kredensial.** Baris: judul, penerbit · tahun, tautan **Detail →** (bila ada `summary`) dan **Verifikasi ↗** (bila ada `credential_url`).
11. **Fokus.** `outline: 2px solid var(--focus); outline-offset: 3px` pada semua elemen interaktif.

## 7. Komponen admin

| Komponen | Spesifikasi |
| --- | --- |
| **AdminShell** | Sidebar: brand, menu (Dashboard, Proyek, Sertifikasi, Profil, Sosial, Timeline, Teknologi, Skill), di bawahnya email admin + "Lihat situs ↗". Topbar: judul halaman + aksi utama di kanan |
| **Kartu statistik** | Panel 16 px, angka Space Grotesk 32 px, label overline. Isi: Published, Draft, Total kredensial, Terakhir diubah |
| **Tabel data** | Header overline. Baris 56 px dengan pemisah `--border`. Hover `--surface-muted`. Kolom proyek: drag handle, judul + slug, status, featured (bintang), diubah, aksi. Di < 760 px berubah menjadi daftar kartu |
| **Badge status** | Kapsul 24 px, titik warna + teks: Published (`--success`), Draft (`--warning`), Archived (`--danger`). Latar = warna yang sama dengan opacity 12% |
| **Input / textarea / select** | Tinggi 44 px, latar `--surface`, border `--border`, radius 12 px. Saat fokus border `--accent`. Label 13 px di atas input. Teks bantu `--text-subtle` 12 px. Error: border dan teks `--danger` + ikon, dihubungkan dengan `aria-describedby` |
| **Slug field** | Prefix statis `/projects/` + input. Tombol "Buat dari judul" |
| **Editor Markdown** | Dua tab: Tulis / Pratinjau. Textarea monospace 14 px, tinggi minimal 320 px. Pratinjau memakai CSS case study publik |
| **Multi-select teknologi** | Input pencarian + chip terpilih yang bisa dihapus. Item baru bisa dibuat langsung dari input |
| **Link list field** | Baris berulang: select tipe · label · URL · tombol hapus · drag handle. Untuk `video`, thumbnail YouTube muncul setelah URL valid |
| **Media upload / dropzone** | Kotak putus-putus `--border-strong`, radius 16 px, teks "Tarik gambar ke sini atau pilih file". Menampilkan progres upload ke Cloudinary, lalu pratinjau + input alt + tombol ganti/hapus. Menolak file selain JPG/PNG/WebP atau > 5 MB sebelum upload |
| **Halaman login** (bila login sendiri) | Panel 24 px di tengah layar, lebar maks 380 px: brand, input password, tombol utama "Masuk", pesan error `--danger`. Tanpa navbar publik |
| **Pilihan pratinjau kartu** | Empat kartu radio kecil yang menampilkan mini `forecast`, `sentiment`, `telemetry`, `image` |
| **Toggle** | Switch 40×22 px untuk Featured, Tampil di marquee, Tersedia untuk kolaborasi |
| **Toast** | Pojok kanan bawah, panel 16 px dengan garis kiri 3 px warna status, hilang setelah 4 detik, `role="status"` |
| **Dialog konfirmasi** | `<dialog>` native, panel 24 px, judul + konsekuensi ("Proyek dan 3 gambarnya akan dihapus permanen"), tombol Batal (sekunder) dan Hapus (latar `--danger`, teks `--on-action`) |
| **Empty state** | Ikon garis + kalimat + tombol utama ("Belum ada proyek. Tambah proyek pertama") |
| **Sticky save bar** | Di form panjang, bar bawah berisi status "Perubahan belum disimpan", tombol Simpan draft dan Publish |

## 8. Gerak

| Gerak | Durasi | Easing |
| --- | --- | --- |
| Hover kartu/tombol | 180–200 ms | `cubic-bezier(.16,1,.3,1)` |
| Perpindahan slide gallery | 500 ms | sama |
| Navbar mengembang | 300 ms | sama |
| Auto-advance gallery | setiap 5 s, pause saat hover/fokus/drag | — |
| Toast masuk/keluar | 200 ms | `ease-out` |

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
  --container: 1320px;
}
```

Pemetaan dari nama variabel lama: `--blue → --accent`, `--action-blue → --action`, `--action-blue-hover → --action-hover`, `--pale → --surface-muted`, `--border-blue → --border-strong`, `--muted → --text-muted`.

## 10. Konten dan aksesibilitas

- Label UI publik campuran Inggris (navigasi, eyebrow) dan Indonesia (isi), seperti implementasi sekarang. UI admin seluruhnya berbahasa Indonesia.
- Semua gambar dari CMS wajib punya `alt`. Form admin menolak simpan bila alt kosong, kecuali ditandai dekoratif.
- Tautan eksternal: `target="_blank" rel="noopener noreferrer"` + ikon ↗.
- Kartu yang bisa diklik tetap punya satu tautan teks eksplisit ("View Project →"), bukan seluruh kartu sebagai satu `<a>` tanpa teks.
- Uji manual di lebar 320, 375, 768, 1440 px dan navigasi penuh dengan keyboard, di publik maupun admin.
