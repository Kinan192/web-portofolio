import type { z } from 'zod'
import { PLATFORMS, STATUS } from '@/lib/constants'
import { categorySchema, credentialSchema, skillSchema, socialLinkSchema, technologySchema, timelineEntrySchema } from '@/lib/validation'
import { STATUS_LABELS } from '../ui/StatusBadge'

// Konfigurasi form & tabel untuk resource dengan pola CRUD yang sama.

export type Row = { id: number } & Record<string, unknown>
type Values = Record<string, unknown>

export type FieldDef =
  | { name: string; label: string; kind: 'text' | 'url' | 'textarea'; help?: string; placeholder?: string; wide?: boolean }
  | { name: string; label: string; kind: 'number'; help?: string }
  | { name: string; label: string; kind: 'select'; options: readonly { value: string; label: string }[]; help?: string }
  | { name: string; label: string; kind: 'toggle' }
  | { name: string; label: string; kind: 'category'; help?: string }
  | { name: string; label: string; kind: 'tags'; help?: string }
  | { name: string; label: string; kind: 'slug'; source: string; sourceLabel: string; prefix: string }

export type ColumnDef = { key: string; label: string; format: 'title' | 'text' | 'bool' | 'status' | 'year'; sub?: string }

export type ResourceConfig = {
  endpoint: string
  singular: string
  emptyMessage: string
  schema: z.ZodType
  fields: FieldDef[]
  columns: ColumnDef[]
  defaults: () => Values
  /** Bila diisi, tombol Ubah/Tambah membuka halaman form terpisah. */
  pageHref?: string
}

const PLATFORM_LABELS: Record<(typeof PLATFORMS)[number], string> = {
  github: 'GitHub', linkedin: 'LinkedIn', email: 'Email', whatsapp: 'WhatsApp', telegram: 'Telegram', instagram: 'Instagram',
  facebook: 'Facebook', x: 'X', youtube: 'YouTube', kaggle: 'Kaggle', medium: 'Medium', website: 'Website',
}

export const RESOURCES = {
  socials: {
    endpoint: '/api/admin/socials',
    singular: 'tautan sosial',
    emptyMessage: 'Belum ada tautan sosial. Tambah tautan pertama',
    schema: socialLinkSchema,
    fields: [
      { name: 'platform', label: 'Platform', kind: 'select', options: PLATFORMS.map(value => ({ value, label: PLATFORM_LABELS[value] })) },
      { name: 'label', label: 'Label', kind: 'text', placeholder: 'GitHub' },
      { name: 'detail', label: 'Detail', kind: 'text', placeholder: 'Kode & eksperimen', help: 'Catatan singkat, belum ditampilkan di situs.' },
      { name: 'url', label: 'URL', kind: 'text', placeholder: 'https://…', help: 'Untuk Email cukup alamat email.' },
      { name: 'showInFooter', label: 'Tampil di footer', kind: 'toggle' },
    ],
    columns: [
      { key: 'label', label: 'Label', format: 'title', sub: 'platform' },
      { key: 'url', label: 'URL', format: 'text' },
      { key: 'showInFooter', label: 'Footer', format: 'bool' },
    ],
    defaults: () => ({ platform: 'github', label: 'GitHub', detail: '', url: '', showInHero: false, showInFooter: true }),
  },
  timeline: {
    endpoint: '/api/admin/timeline',
    singular: 'milestone',
    emptyMessage: 'Belum ada milestone. Tambah milestone pertama',
    schema: timelineEntrySchema,
    fields: [
      { name: 'label', label: 'Label', kind: 'text', placeholder: 'Pendidikan, Pengalaman, Fokus saat ini', help: 'Urutkan dari yang terlama. Item paling bawah disorot sebagai posisi saat ini.' },
      { name: 'period', label: 'Periode', kind: 'text', placeholder: 'Feb 2025 – Mei 2025', help: 'Boleh dikosongkan.' },
      { name: 'title', label: 'Posisi atau judul', kind: 'text' },
      { name: 'place', label: 'Tempat', kind: 'text' },
      { name: 'description', label: 'Ringkasan', kind: 'textarea', wide: true, help: 'Tampil di kartu pengalaman, maksimal tiga baris; lengkapnya di balik kartu.' },
      { name: 'details', label: 'Detail lengkap (Markdown)', kind: 'textarea', wide: true, placeholder: '- Tugas atau pencapaian\n- Tools yang dipakai\n- Hasil yang bisa diukur', help: 'Tampil di balik kartu saat pengalaman diklik. Mendukung Markdown: daftar, **tebal**, tautan.' },
      { name: 'tags', label: 'Tag', kind: 'tags' },
    ],
    columns: [
      { key: 'title', label: 'Judul', format: 'title', sub: 'label' },
      { key: 'place', label: 'Tempat', format: 'text' },
    ],
    defaults: () => ({ label: '', period: '', title: '', place: '', description: '', details: '', tags: [] }),
  },
  categories: {
    endpoint: '/api/admin/categories',
    singular: 'kategori',
    emptyMessage: 'Belum ada kategori. Tambah kategori pertama',
    schema: categorySchema,
    fields: [
      { name: 'name', label: 'Nama', kind: 'text', placeholder: 'Data Analyst, Data Science, Web Developer', help: 'Tampil sebagai filter di halaman All Projects. Mengganti nama ikut memperbarui proyeknya.' },
      { name: 'slug', label: 'Slug', kind: 'slug', source: 'name', sourceLabel: 'nama', prefix: '/projects/category/' },
    ],
    columns: [
      { key: 'name', label: 'Nama', format: 'title', sub: 'slug' },
    ],
    defaults: () => ({ name: '', slug: '' }),
  },
  technologies: {
    endpoint: '/api/admin/technologies',
    singular: 'teknologi',
    emptyMessage: 'Belum ada teknologi. Tambah teknologi pertama',
    schema: technologySchema,
    fields: [
      { name: 'name', label: 'Nama', kind: 'text', placeholder: 'TensorFlow' },
      { name: 'slug', label: 'Slug', kind: 'slug', source: 'name', sourceLabel: 'nama', prefix: '/projects?tech=' },
      { name: 'devicon', label: 'Ikon devicon', kind: 'text', placeholder: 'tensorflow/tensorflow-original.svg', help: 'Path dari devicon.dev, dipakai di marquee hero.', wide: true },
      { name: 'showInMarquee', label: 'Tampil di marquee', kind: 'toggle' },
    ],
    columns: [
      { key: 'name', label: 'Nama', format: 'title', sub: 'slug' },
      { key: 'devicon', label: 'Ikon', format: 'text' },
      { key: 'showInMarquee', label: 'Marquee', format: 'bool' },
    ],
    defaults: () => ({ name: '', slug: '', devicon: '', showInMarquee: false }),
  },
  skills: {
    endpoint: '/api/admin/skills',
    singular: 'skill',
    emptyMessage: 'Belum ada skill. Tambah skill pertama',
    schema: skillSchema,
    fields: [
      { name: 'name', label: 'Nama', kind: 'text', placeholder: 'Python' },
      { name: 'detail', label: 'Detail', kind: 'text', placeholder: 'NumPy, SciPy, Pandas', help: 'Nama tools dipisah koma. Logo muncul otomatis untuk tools yang dikenal.' },
    ],
    columns: [
      { key: 'name', label: 'Nama', format: 'title' },
      { key: 'detail', label: 'Detail', format: 'text' },
    ],
    defaults: () => ({ name: '', detail: '' }),
  },
  credentials: {
    endpoint: '/api/admin/credentials',
    singular: 'kredensial',
    emptyMessage: 'Belum ada kredensial. Tambah kredensial pertama',
    schema: credentialSchema,
    pageHref: '/admin/credentials',
    fields: [
      { name: 'title', label: 'Judul resmi', kind: 'text', help: 'Sesuai bukti sertifikat.', wide: true },
      { name: 'slug', label: 'Slug', kind: 'slug', source: 'title', sourceLabel: 'judul', prefix: '/certifications/' },
      { name: 'issuer', label: 'Penerbit', kind: 'text' },
      { name: 'categoryId', label: 'Kategori', kind: 'category', help: 'Daftar kategori yang sama dengan proyek. Kelola di menu Kategori.' },
      { name: 'issuedYear', label: 'Tahun terbit', kind: 'number' },
      { name: 'credentialUrl', label: 'URL verifikasi', kind: 'url', placeholder: 'https://', wide: true },
      { name: 'summary', label: 'Ringkasan', kind: 'textarea', help: 'Tampil di halaman detail sertifikat.', wide: true },
      { name: 'skills', label: 'Skill', kind: 'tags' },
      { name: 'status', label: 'Status', kind: 'select', options: STATUS.map(value => ({ value, label: STATUS_LABELS[value] })) },
    ],
    columns: [
      { key: 'title', label: 'Judul', format: 'title', sub: 'issuer' },
      { key: 'categoryName', label: 'Kategori', format: 'text' },
      { key: 'issuedYear', label: 'Tahun', format: 'year' },
      { key: 'status', label: 'Status', format: 'status' },
    ],
    defaults: () => ({ title: '', slug: '', issuer: '', categoryId: null, issuedYear: new Date().getFullYear(), credentialUrl: '', summary: '', skills: [], status: 'published' }),
  },
} satisfies Record<string, ResourceConfig>

export type ResourceKey = keyof typeof RESOURCES

/** Nilai form dari baris database (null → string kosong). */
export function toFormValues(config: ResourceConfig, row?: Row): Values {
  const values = config.defaults()
  if (!row) return values
  for (const field of config.fields) {
    const value = row[field.name]
    values[field.name] = value ?? (field.kind === 'tags' ? [] : field.kind === 'toggle' ? false : field.kind === 'category' ? null : '')
  }
  return values
}
