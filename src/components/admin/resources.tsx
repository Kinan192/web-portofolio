import { useState } from 'react'
import type { z } from 'zod'
import { credentialSchema, PLATFORMS, skillSchema, socialLinkSchema, STATUS, technologySchema, timelineEntrySchema } from '@/lib/validation'
import { slugify } from '@/lib/slug'
import SlugField from './SlugField'
import { SelectField, STATUS_LABELS, StatusBadge, TagsField, TextField, Toggle, type Status } from './ui'

// Konfigurasi form & tabel untuk resource dengan pola CRUD yang sama.

export type Row = { id: number } & Record<string, unknown>
type Values = Record<string, unknown>

export type FieldDef =
  | { name: string; label: string; kind: 'text' | 'url' | 'textarea'; help?: string; placeholder?: string; wide?: boolean }
  | { name: string; label: string; kind: 'number'; help?: string }
  | { name: string; label: string; kind: 'select'; options: readonly { value: string; label: string }[]; help?: string }
  | { name: string; label: string; kind: 'toggle' }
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
  github: 'GitHub', linkedin: 'LinkedIn', email: 'Email', youtube: 'YouTube', instagram: 'Instagram', x: 'X', website: 'Website',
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
      { name: 'detail', label: 'Detail', kind: 'text', placeholder: 'Kode & eksperimen', help: 'Subjudul kecil di hero.' },
      { name: 'url', label: 'URL', kind: 'text', placeholder: 'https://…', help: 'Untuk Email cukup alamat email.' },
      { name: 'showInHero', label: 'Tampil di hero', kind: 'toggle' },
      { name: 'showInFooter', label: 'Tampil di footer', kind: 'toggle' },
    ],
    columns: [
      { key: 'label', label: 'Label', format: 'title', sub: 'platform' },
      { key: 'url', label: 'URL', format: 'text' },
      { key: 'showInHero', label: 'Hero', format: 'bool' },
      { key: 'showInFooter', label: 'Footer', format: 'bool' },
    ],
    defaults: () => ({ platform: 'github', label: 'GitHub', detail: '', url: '', showInHero: true, showInFooter: true }),
  },
  timeline: {
    endpoint: '/api/admin/timeline',
    singular: 'milestone',
    emptyMessage: 'Belum ada milestone. Tambah milestone pertama',
    schema: timelineEntrySchema,
    fields: [
      { name: 'label', label: 'Label', kind: 'text', placeholder: 'Pendidikan, Pengalaman, Fokus saat ini' },
      { name: 'title', label: 'Judul', kind: 'text' },
      { name: 'place', label: 'Tempat', kind: 'text', wide: true },
      { name: 'description', label: 'Deskripsi', kind: 'textarea', wide: true },
      { name: 'tags', label: 'Tag', kind: 'tags' },
    ],
    columns: [
      { key: 'title', label: 'Judul', format: 'title', sub: 'label' },
      { key: 'place', label: 'Tempat', format: 'text' },
    ],
    defaults: () => ({ label: '', title: '', place: '', description: '', tags: [] }),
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
      { name: 'detail', label: 'Detail', kind: 'text', placeholder: 'NumPy, SciPy, Pandas' },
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
      { name: 'issuedYear', label: 'Tahun terbit', kind: 'number' },
      { name: 'credentialUrl', label: 'URL verifikasi', kind: 'url', placeholder: 'https://', wide: true },
      { name: 'summary', label: 'Ringkasan', kind: 'textarea', help: 'Bila terisi, halaman detail diterbitkan.', wide: true },
      { name: 'skills', label: 'Skill', kind: 'tags' },
      { name: 'status', label: 'Status', kind: 'select', options: STATUS.map(value => ({ value, label: STATUS_LABELS[value] })) },
    ],
    columns: [
      { key: 'title', label: 'Judul', format: 'title', sub: 'issuer' },
      { key: 'issuedYear', label: 'Tahun', format: 'year' },
      { key: 'status', label: 'Status', format: 'status' },
    ],
    defaults: () => ({ title: '', slug: '', issuer: '', issuedYear: new Date().getFullYear(), credentialUrl: '', summary: '', skills: [], status: 'published' }),
  },
} satisfies Record<string, ResourceConfig>

export type ResourceKey = keyof typeof RESOURCES

export function formatCell(row: Row, column: ColumnDef) {
  const value = row[column.key]
  if (column.format === 'title') {
    return <><strong>{String(value ?? '')}</strong>{column.sub && row[column.sub] ? <small>{String(row[column.sub])}</small> : null}</>
  }
  if (column.format === 'bool') return value ? 'Ya' : 'Tidak'
  if (column.format === 'status') return <StatusBadge status={value as Status} />
  return value === null || value === undefined || value === '' ? '—' : String(value)
}

/** Nilai form dari baris database (null → string kosong). */
export function toFormValues(config: ResourceConfig, row?: Row): Values {
  const values = config.defaults()
  if (!row) return values
  for (const field of config.fields) {
    const value = row[field.name]
    values[field.name] = value ?? (field.kind === 'tags' ? [] : field.kind === 'toggle' ? false : '')
  }
  return values
}

/** Render semua field resource. */
export function ResourceFields({ config, values, onChange, errors, isNew }: {
  config: ResourceConfig
  values: Values
  onChange: (values: Values) => void
  errors: Record<string, string>
  isNew: boolean
}) {
  const [slugTouched, setSlugTouched] = useState(!isNew)
  const slugField = config.fields.find((field): field is Extract<FieldDef, { kind: 'slug' }> => field.kind === 'slug')

  const set = (name: string, value: unknown) => {
    const next = { ...values, [name]: value }
    if (slugField && name === slugField.source && !slugTouched) next[slugField.name] = slugify(String(value))
    onChange(next)
  }

  return (
    <div className="form-grid">
      {config.fields.map(field => {
        const error = errors[field.name]
        const wide = 'wide' in field && field.wide ? 'span-2' : undefined
        switch (field.kind) {
          case 'text':
          case 'url':
            return <TextField key={field.name} className={wide} label={field.label} type={field.kind === 'url' ? 'url' : 'text'} value={String(values[field.name] ?? '')} onChange={value => set(field.name, value)} error={error} help={field.help} placeholder={field.placeholder} />
          case 'textarea':
            return <TextField key={field.name} className={wide ?? 'span-2'} multiline label={field.label} value={String(values[field.name] ?? '')} onChange={value => set(field.name, value)} error={error} help={field.help} placeholder={field.placeholder} />
          case 'number':
            return <TextField key={field.name} label={field.label} type="number" value={String(values[field.name] ?? '')} onChange={value => set(field.name, value === '' ? '' : Number(value))} error={error} help={field.help} />
          case 'select':
            return <SelectField key={field.name} label={field.label} value={String(values[field.name] ?? '')} options={field.options} onChange={value => set(field.name, value)} error={error} help={field.help} />
          case 'toggle':
            return <div key={field.name} style={{ alignSelf: 'end' }}><Toggle label={field.label} checked={Boolean(values[field.name])} onChange={value => set(field.name, value)} /></div>
          case 'tags':
            return <div key={field.name} className="span-2"><TagsField label={field.label} value={(values[field.name] as string[]) ?? []} onChange={value => set(field.name, value)} error={error} help={field.help} /></div>
          case 'slug':
            return (
              <div key={field.name} className="span-2">
                <SlugField value={String(values[field.name] ?? '')} source={String(values[field.source] ?? '')} prefix={field.prefix} sourceLabel={field.sourceLabel} error={error}
                  onChange={value => { setSlugTouched(true); onChange({ ...values, [field.name]: value }) }} />
              </div>
            )
        }
      })}
    </div>
  )
}
