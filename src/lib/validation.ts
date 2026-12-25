import { z } from 'zod'
import { SLUG_PATTERN } from './slug'
import { extractYouTubeId, isYouTubeUrl } from './youtube'

export const STATUS = ['draft', 'published', 'archived'] as const
export const PREVIEW_KINDS = ['forecast', 'sentiment', 'telemetry', 'image'] as const
export const LINK_TYPES = ['repo', 'demo', 'video', 'paper', 'slides', 'other'] as const
export const PLATFORMS = ['github', 'linkedin', 'email', 'youtube', 'instagram', 'x', 'website'] as const

export const UPLOAD_MAX_BYTES = 5 * 1024 * 1024
export const UPLOAD_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const
export const UPLOAD_FORMATS = ['jpg', 'png', 'webp'] as const

const optionalText = (max = 5000) => z.string().trim().max(max).nullish().transform(value => value || null)
const id = z.number().int().positive()

export const slugSchema = z.string().trim()
  .min(3, 'Slug minimal 3 karakter')
  .max(80, 'Slug maksimal 80 karakter')
  .regex(SLUG_PATTERN, 'Slug hanya huruf kecil, angka, dan tanda hubung')
export const titleSchema = z.string().trim().min(3, 'Judul minimal 3 karakter').max(120, 'Judul maksimal 120 karakter')
export const httpsUrl = z.string().trim().pipe(z.url('URL tidak valid')).refine(value => value.startsWith('https://'), 'URL harus diawali https://')
const optionalHttpsUrl = z.union([httpsUrl, z.literal('')]).nullish().transform(value => value || null)
export const emailSchema = z.string().trim().pipe(z.email('Format email tidak valid'))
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
  slug: slugSchema,
  title: titleSchema,
  category: z.string().trim().min(1, 'Kategori wajib diisi').max(60),
  problem: z.string().trim().min(10, 'Ringkasan masalah minimal 10 karakter').max(200, 'Ringkasan masalah maksimal 200 karakter'),
  contribution: optionalText(1000),
  approach: optionalText(1000),
  caseStudyMd: optionalText(100_000),
  previewKind: z.enum(PREVIEW_KINDS),
  thumbnailMediaId: id.nullish().transform(value => value ?? null),
  status: z.enum(STATUS),
  isFeatured: z.boolean(),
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
export type ProjectInput = z.input<typeof projectSchema>
export type ProjectData = z.output<typeof projectSchema>

export const credentialSchema = z.object({
  slug: slugSchema,
  title: titleSchema,
  issuer: z.string().trim().min(1, 'Penerbit wajib diisi').max(120),
  issuedYear: z.number().int().min(2000, 'Tahun minimal 2000').refine(year => year <= currentYear(), 'Tahun tidak boleh melebihi tahun berjalan'),
  credentialUrl: optionalHttpsUrl,
  summary: optionalText(2000),
  skills: z.array(z.string().trim().min(1).max(60)).max(30),
  status: z.enum(STATUS),
})
export type CredentialInput = z.input<typeof credentialSchema>

export const profileSchema = z.object({
  name: z.string().trim().min(1).max(120),
  shortName: z.string().trim().min(1).max(60),
  heroName: z.string().trim().min(1).max(30),
  role: z.string().trim().min(1).max(120),
  intro: z.string().trim().min(1).max(400),
  aboutHeadline: z.string().trim().min(1).max(200),
  aboutDescription: z.string().trim().min(1).max(2000),
  contactDescription: z.string().trim().min(1).max(1000),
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
  if (!result.success) ctx.addIssue({ code: 'custom', path: ['url'], message: result.error.issues[0]?.message ?? 'URL tidak valid' })
})

export const technologySchema = z.object({
  name: z.string().trim().min(1, 'Nama wajib diisi').max(60),
  slug: slugSchema,
  devicon: optionalText(200),
  showInMarquee: z.boolean(),
})

export const timelineEntrySchema = z.object({
  label: z.string().trim().min(1, 'Label wajib diisi').max(60),
  title: z.string().trim().min(1, 'Judul wajib diisi').max(120),
  place: z.string().trim().min(1, 'Tempat wajib diisi').max(120),
  description: optionalText(1000),
  tags: z.array(z.string().trim().min(1).max(40)).max(12),
})

export const skillSchema = z.object({
  name: z.string().trim().min(1, 'Nama wajib diisi').max(60),
  detail: optionalText(200),
})

export const reorderSchema = z.array(z.object({ id, sortOrder: z.number().int().min(0) })).max(500)

/** `null` = alt belum diisi, `''` = gambar ditandai dekoratif. */
const altText = z.string().trim().max(300).nullable()

export const mediaSignSchema = z.object({ folder: z.enum(['projects', 'profile', 'gallery']) })
export const mediaRecordSchema = z.object({
  public_id: z.string().min(1).max(255),
  version: z.number().int().positive(),
  format: z.enum(UPLOAD_FORMATS),
  bytes: z.number().int().positive().max(UPLOAD_MAX_BYTES),
  width: z.number().int().positive().nullish(),
  height: z.number().int().positive().nullish(),
  alt: altText,
})
export const mediaAltSchema = z.object({ alt: altText })

export const loginSchema = z.object({ password: z.string().min(1, 'Password wajib diisi').max(200) })

/** Pesan galat per field untuk ditampilkan di form admin. */
export function fieldErrors(error: z.ZodError) {
  const errors: Record<string, string> = {}
  for (const issue of error.issues) {
    const key = issue.path.join('.') || '_'
    errors[key] ??= issue.message
  }
  return errors
}
