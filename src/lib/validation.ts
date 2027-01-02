import { z } from 'zod'
import indonesian from 'zod/v4/locales/id.js'
import { LINK_TYPES, PLATFORMS, PREVIEW_KINDS, STATUS, UPLOAD_FORMATS, UPLOAD_MAX_BYTES } from './constants'
import { technologySlug } from './slug'
import { extractYouTubeId, isYouTubeUrl } from './youtube'

// Pesan yang tidak ditulis sendiri di bawah (misalnya teks terlalu panjang) tetap berbahasa Indonesia.
z.config(indonesian())

const requiredText = (max: number) => z.string().trim().min(1, 'Wajib diisi').max(max, `Maksimal ${max} karakter`)
const optionalText = (max = 5000) => z.string().trim().max(max, `Maksimal ${max} karakter`).nullish().transform(value => value || null)
const id = z.number().int().positive()

export const titleSchema = z.string().trim().min(3, 'Judul minimal 3 karakter').max(120, 'Judul maksimal 120 karakter')
export const httpsUrl = z.string().trim().min(1, 'Tautan wajib diisi').pipe(z.url('Tautan tidak valid')).refine(value => value.startsWith('https://'), 'Tautan harus diawali https://')
const optionalHttpsUrl = z.union([httpsUrl, z.literal('')]).nullish().transform(value => value || null)
export const emailSchema = z.string().trim().min(1, 'Alamat email wajib diisi').pipe(z.email('Alamat email tidak valid'))
const currentYear = () => new Date().getFullYear()

export const projectLinkSchema = z.object({
  type: z.enum(LINK_TYPES),
  label: z.string().trim().min(1, 'Label wajib diisi').max(80),
  url: httpsUrl,
}).transform((link, ctx) => {
  let youtubeId: string | null = null
  if (link.type === 'video' && isYouTubeUrl(link.url)) {
    youtubeId = extractYouTubeId(link.url)
    if (!youtubeId) ctx.addIssue({ code: 'custom', path: ['url'], message: 'ID video YouTube tidak ditemukan' })
  }
  return { ...link, youtubeId }
})

export const projectMediaSchema = z.object({ mediaId: id, caption: optionalText(300) })

export const projectSchema = z.object({
  title: titleSchema,
  categoryId: z.number({ error: 'Pilih kategori' }).int().positive('Pilih kategori'),
  problem: z.string().trim().min(10, 'Tulis minimal 10 karakter').max(200, 'Maksimal 200 karakter'),
  contribution: optionalText(1000),
  approach: optionalText(1000),
  result: optionalText(120),
  caseStudyMd: optionalText(100_000),
  previewKind: z.enum(PREVIEW_KINDS),
  thumbnailMediaId: id.nullish().transform(value => value ?? null),
  status: z.enum(STATUS),
  isFeatured: z.boolean(),
  /** Bulan yang tampil di situs (`2026-05`); kosong = otomatis saat pertama ditayangkan. */
  publishedMonth: z.string().regex(/^(\d{4}-(0[1-9]|1[0-2]))?$/, 'Format bulan tidak valid').nullish().transform(value => value || null),
  technologies: z.array(z.string().trim().min(1).max(60)).max(30),
  links: z.array(projectLinkSchema).max(20),
  media: z.array(projectMediaSchema).max(30),
}).superRefine((project, ctx) => {
  if (project.previewKind === 'image' && !project.thumbnailMediaId) {
    ctx.addIssue({ code: 'custom', path: ['thumbnailMediaId'], message: 'Thumbnail wajib untuk pratinjau gambar' })
  }
  if (project.status === 'published' && project.technologies.length === 0) {
    ctx.addIssue({ code: 'custom', path: ['technologies'], message: 'Proyek yang dipublikasikan butuh minimal 1 teknologi' })
  }
})
/** Perubahan cepat dari tabel proyek. */
export const projectPatchSchema = z.object({ status: z.enum(STATUS).optional(), isFeatured: z.boolean().optional() })
export type ProjectInput = z.input<typeof projectSchema>
export type ProjectData = z.output<typeof projectSchema>

export const categorySchema = z.object({
  name: z.string().trim().min(2, 'Nama minimal 2 karakter').max(40, 'Nama maksimal 40 karakter'),
})

export const credentialSchema = z.object({
  title: titleSchema,
  issuer: z.string().trim().min(1, 'Penerbit wajib diisi').max(120),
  categoryId: id.nullish().transform(value => value ?? null),
  issuedYear: z.number('Tahun wajib diisi').int().min(2000, 'Tahun minimal 2000').refine(year => year <= currentYear(), 'Tahun tidak boleh melebihi tahun berjalan'),
  issuedMonth: z.number().int().min(1).max(12).nullish().transform(value => value ?? null),
  credentialUrl: optionalHttpsUrl,
  imageMediaId: id.nullish().transform(value => value ?? null),
  summary: optionalText(2000),
  skills: z.array(z.string().trim().min(1).max(60)).max(30),
  status: z.enum(STATUS),
}).superRefine((credential, ctx) => {
  const now = new Date()
  if (credential.issuedMonth && credential.issuedYear === now.getFullYear() && credential.issuedMonth > now.getMonth() + 1) {
    ctx.addIssue({ code: 'custom', path: ['issuedMonth'], message: 'Bulan ini belum lewat' })
  }
})
export type CredentialInput = z.input<typeof credentialSchema>

export const profileSchema = z.object({
  name: requiredText(120),
  shortName: requiredText(60),
  heroName: requiredText(30),
  role: requiredText(120),
  intro: requiredText(400),
  aboutHeadline: requiredText(200),
  aboutDescription: requiredText(2000),
  contactDescription: requiredText(1000),
  responseNote: optionalText(300),
  location: optionalText(80),
  timezoneLabel: optionalText(80),
  isAvailable: z.boolean(),
  photoMediaId: id.nullish().transform(value => value ?? null),
  aboutPhotoMediaId: id.nullish().transform(value => value ?? null),
  cvUrl: optionalText(300),
  seoTitle: optionalText(120),
  seoDescription: optionalText(300),
})
export type ProfileInput = z.input<typeof profileSchema>

export const socialLinkSchema = z.object({
  platform: z.enum(PLATFORMS),
  label: z.string().trim().min(1, 'Label wajib diisi').max(40),
  detail: optionalText(80),
  url: z.string().trim(),
  showInHero: z.boolean(),
  showInFooter: z.boolean(),
}).superRefine((link, ctx) => {
  const result = (link.platform === 'email' ? emailSchema : httpsUrl).safeParse(link.url)
  if (!result.success) ctx.addIssue({ code: 'custom', path: ['url'], message: result.error.issues[0]?.message ?? 'Tautan tidak valid' })
})

export const technologySchema = z.object({
  name: z.string().trim().min(1, 'Nama wajib diisi').max(60),
  devicon: optionalText(200),
  showInMarquee: z.boolean(),
}).transform(technology => ({ ...technology, slug: technologySlug(technology.name) }))

export const timelineEntrySchema = z.object({
  label: z.string().trim().min(1, 'Label wajib diisi').max(60),
  title: z.string().trim().min(1, 'Judul wajib diisi').max(120),
  period: optionalText(60),
  place: z.string().trim().min(1, 'Tempat wajib diisi').max(120),
  description: optionalText(1000),
  details: optionalText(20_000),
  tags: z.array(z.string().trim().min(1).max(40)).max(12),
})

export const skillSchema = z.object({
  name: z.string().trim().min(1, 'Nama wajib diisi').max(60),
  detail: optionalText(200),
})

export const reorderSchema = z.array(z.object({ id, sortOrder: z.number().int().min(0) })).max(500)

export const mediaSignSchema = z.object({ folder: z.enum(['projects', 'profile', 'gallery', 'credentials']) })
export const mediaRecordSchema = z.object({
  public_id: z.string().min(1).max(255),
  version: z.number().int().positive(),
  format: z.enum(UPLOAD_FORMATS),
  bytes: z.number().int().positive().max(UPLOAD_MAX_BYTES),
  width: z.number().int().positive().nullish(),
  height: z.number().int().positive().nullish(),
})

/** Pesan galat per field untuk ditampilkan di form admin. */
export function fieldErrors(error: z.ZodError) {
  const errors: Record<string, string> = {}
  for (const issue of error.issues) {
    const key = issue.path.join('.') || '_'
    errors[key] ??= issue.message
  }
  return errors
}
