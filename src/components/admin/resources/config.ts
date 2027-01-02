import type { z } from 'zod'
import { PLATFORMS } from '@/lib/constants'
import { knownIcon } from '@/lib/techIcons'
import { categorySchema, credentialSchema, skillSchema, socialLinkSchema, technologySchema, timelineEntrySchema } from '@/lib/validation'
import type { OrderedRow } from '../useRows'

// Konfigurasi form dan tabel untuk menu dengan pola CRUD yang sama.

export type Row = OrderedRow & Record<string, unknown>
export type Values = Record<string, unknown>

type Base = { name: string; label: string; help?: string; optional?: boolean; wide?: boolean }
export type FieldDef = Base & (
  | { kind: 'text' | 'url' | 'number'; placeholder?: string }
  | { kind: 'textarea' | 'markdown'; placeholder?: string }
  /** `unique`: pilihan yang sudah dipakai baris lain dinonaktifkan. */
  | { kind: 'select'; options: readonly { value: string; label: string }[]; unique?: boolean }
  | { kind: 'toggle' | 'category' | 'month' | 'tags' | 'icon' }
  /** Teks "NumPy, Pandas" di database, tampil sebagai chip berlogo di form. */
  | { kind: 'tools' }
)

export type ColumnDef = { key: string; label: string } & (
  | { format: 'title'; sub?: string; icon?: string; image?: string }
  | { format: 'text' | 'status' | 'toggle' }
  /** Jumlah pemakaian, misalnya `{ projectCount: 'proyek' }`. */
  | { format: 'usage'; units: Record<string, string> }
)

export type ResourceConfig = {
  endpoint: string
  singular: string
  schema: z.ZodType
  fields: FieldDef[]
  columns: ColumnDef[]
  defaults: () => Values
  /** Isian lain yang ikut berubah saat satu isian diubah (misalnya label mengikuti platform). */
  derive?: (previous: Values, next: Values) => Values
  /** Catatan tambahan di dialog hapus. */
  deleteNote?: (row: Row) => string | undefined
  /** Bila diisi, Ubah/Tambah membuka halaman form sendiri. */
  pageHref?: string
  /** URL publik sebuah baris, untuk "Lihat di situs". */
  publicHref?: (row: Row) => string | null
}

export const PLATFORM_LABELS: Record<(typeof PLATFORMS)[number], string> = {
  github: 'GitHub', linkedin: 'LinkedIn', email: 'Email', whatsapp: 'WhatsApp', telegram: 'Telegram', instagram: 'Instagram',
  facebook: 'Facebook', x: 'X', youtube: 'YouTube', kaggle: 'Kaggle', medium: 'Medium', website: 'Website',
}
const platformLabel = (value: unknown) => PLATFORM_LABELS[value as keyof typeof PLATFORM_LABELS]
const usedBy = (count: unknown) => Number(count ?? 0)

export const RESOURCES: Record<ResourceKey, ResourceConfig> = {
  socials: {
    endpoint: '/api/admin/socials',
    singular: 'kontak',
    schema: socialLinkSchema,
    fields: [
      { name: 'platform', label: 'Platform', kind: 'select', unique: true, options: PLATFORMS.map(value => ({ value, label: PLATFORM_LABELS[value] })) },
      { name: 'label', label: 'Nama yang tampil', kind: 'text' },
      { name: 'url', label: 'Tautan', kind: 'text', placeholder: 'https://', wide: true, help: 'Untuk Email isi alamatnya saja. WhatsApp: https://wa.me/62…' },
      { name: 'detail', label: 'Teks di bawah nama', kind: 'text', optional: true, wide: true, help: 'Kosongkan untuk menampilkan tautannya.' },
      { name: 'showInFooter', label: 'Tampilkan juga di footer', kind: 'toggle', help: 'Di halaman Projects dan Certifications.' },
    ],
    columns: [
      { key: 'label', label: 'Kontak', format: 'title', sub: 'url' },
      { key: 'showInFooter', label: 'Di footer', format: 'toggle' },
    ],
    defaults: () => ({ platform: 'github', label: 'GitHub', detail: '', url: '', showInHero: false, showInFooter: true }),
    derive: (previous, next) => (previous.platform !== next.platform && (!next.label || next.label === platformLabel(previous.platform))
      ? { ...next, label: platformLabel(next.platform) }
      : next),
  },
  timeline: {
    endpoint: '/api/admin/timeline',
    singular: 'pengalaman',
    schema: timelineEntrySchema,
    fields: [
      { name: 'title', label: 'Posisi atau judul', kind: 'text', wide: true },
      { name: 'place', label: 'Tempat', kind: 'text' },
      { name: 'period', label: 'Periode', kind: 'text', optional: true, placeholder: 'Feb 2025 – Mei 2025' },
      { name: 'label', label: 'Jenis', kind: 'text', placeholder: 'Pendidikan, Magang, Organisasi' },
      { name: 'description', label: 'Ringkasan', kind: 'textarea', optional: true, wide: true, help: 'Tampil di bagian depan kartu, maksimal tiga baris.' },
      { name: 'details', label: 'Detail lengkap', kind: 'markdown', wide: true, placeholder: '- Tugas atau pencapaian\n- Hasil yang bisa diukur', help: 'Tampil saat kartunya diklik.' },
      { name: 'tags', label: 'Tag', kind: 'tags', optional: true, wide: true },
    ],
    columns: [
      { key: 'title', label: 'Pengalaman', format: 'title', sub: 'place' },
      { key: 'label', label: 'Jenis', format: 'text' },
      { key: 'period', label: 'Periode', format: 'text' },
    ],
    defaults: () => ({ label: '', period: '', title: '', place: '', description: '', details: '', tags: [] }),
  },
  categories: {
    endpoint: '/api/admin/categories',
    singular: 'kategori',
    schema: categorySchema,
    fields: [
      { name: 'name', label: 'Nama', kind: 'text', placeholder: 'Data Science', wide: true },
    ],
    columns: [
      { key: 'name', label: 'Kategori', format: 'title' },
      { key: 'usage', label: 'Dipakai', format: 'usage', units: { projectCount: 'proyek', credentialCount: 'sertifikat' } },
    ],
    defaults: () => ({ name: '' }),
    deleteNote: row => (usedBy(row.projectCount) + usedBy(row.credentialCount) ? 'Kategori ini masih dipakai, jadi pindahkan dulu isinya ke kategori lain.' : undefined),
  },
  technologies: {
    endpoint: '/api/admin/technologies',
    singular: 'teknologi',
    schema: technologySchema,
    fields: [
      { name: 'name', label: 'Nama', kind: 'text', placeholder: 'TensorFlow', wide: true },
      { name: 'devicon', label: 'Logo', kind: 'icon', wide: true },
      { name: 'showInMarquee', label: 'Tampilkan di beranda', kind: 'toggle', help: 'Logonya mengitari foto hero dan berjalan di bagian Tech Stack.' },
    ],
    columns: [
      { key: 'name', label: 'Teknologi', format: 'title', icon: 'devicon' },
      { key: 'usage', label: 'Dipakai', format: 'usage', units: { projectCount: 'proyek' } },
      { key: 'showInMarquee', label: 'Di beranda', format: 'toggle' },
    ],
    defaults: () => ({ name: '', devicon: '', showInMarquee: false }),
    // Logo terisi sendiri bila namanya dikenal.
    derive: (previous, next) => {
      if (previous.name === next.name) return next
      const automatic = !next.devicon || next.devicon === knownIcon(String(previous.name))
      return automatic ? { ...next, devicon: knownIcon(String(next.name)) ?? '' } : next
    },
    deleteNote: row => (usedBy(row.projectCount) ? `Teknologi ini juga akan hilang dari ${row.projectCount} proyek.` : undefined),
  },
  skills: {
    endpoint: '/api/admin/skills',
    singular: 'skill',
    schema: skillSchema,
    fields: [
      { name: 'name', label: 'Kelompok skill', kind: 'text', placeholder: 'Machine Learning', wide: true },
      { name: 'detail', label: 'Tools', kind: 'tools', optional: true, wide: true, help: 'Logo muncul otomatis untuk tools yang dikenal atau yang ada di menu Teknologi.' },
    ],
    columns: [
      { key: 'name', label: 'Skill', format: 'title' },
      { key: 'detail', label: 'Tools', format: 'text' },
    ],
    defaults: () => ({ name: '', detail: '' }),
  },
  credentials: {
    endpoint: '/api/admin/credentials',
    singular: 'sertifikat',
    schema: credentialSchema,
    pageHref: '/admin/credentials',
    publicHref: row => (row.status === 'published' ? `/certifications/${row.slug}` : null),
    fields: [
      { name: 'title', label: 'Judul', kind: 'text', wide: true, help: 'Tulis sama persis seperti di sertifikat.' },
      { name: 'issuer', label: 'Penerbit', kind: 'text', wide: true },
      { name: 'issuedMonth', label: 'Bulan terbit', kind: 'month' },
      { name: 'issuedYear', label: 'Tahun terbit', kind: 'number' },
      { name: 'categoryId', label: 'Kategori', kind: 'category', wide: true },
      { name: 'credentialUrl', label: 'Tautan verifikasi', kind: 'url', optional: true, placeholder: 'https://', wide: true },
      { name: 'summary', label: 'Ringkasan', kind: 'textarea', optional: true, wide: true },
      { name: 'skills', label: 'Skill yang dipelajari', kind: 'tags', optional: true, wide: true },
    ],
    columns: [
      { key: 'title', label: 'Sertifikat', format: 'title', sub: 'issuer', image: 'thumbnail' },
      { key: 'categoryName', label: 'Kategori', format: 'text' },
      { key: 'issued', label: 'Terbit', format: 'text' },
      { key: 'status', label: 'Status', format: 'status' },
    ],
    // `image` diisi lewat MediaUpload di CredentialForm, lalu dikirim sebagai `imageMediaId`.
    defaults: () => ({ image: null, title: '', issuer: '', categoryId: null, issuedMonth: null, issuedYear: new Date().getFullYear(), credentialUrl: '', summary: '', skills: [], status: 'published' }),
  },
}

export type ResourceKey = 'socials' | 'timeline' | 'categories' | 'technologies' | 'skills' | 'credentials'

/** Nilai form dari baris database (null → string kosong). Kolom di luar form ikut dibawa bila ada di `defaults`. */
export function toFormValues(config: ResourceConfig, row?: Row): Values {
  const values = config.defaults()
  if (!row) return values
  for (const [name, fallback] of Object.entries(values)) values[name] = row[name] ?? (Array.isArray(fallback) ? [] : fallback === null ? null : typeof fallback === 'boolean' ? false : '')
  return values
}
