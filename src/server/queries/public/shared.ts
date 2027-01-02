// Helper bersama query publik: filter published, kolom kartu, data layout (SiteView), pagination.

import { and, asc, eq, sql } from 'drizzle-orm'
import { getDb } from '../../db/client'
import { categories, media, profile, projects, projectTechnologies, socialLinks, technologies } from '../../db/schema'
import { toImageView, type ImageView } from '../../cloudinary'
import { PAGE_SIZE } from '@/lib/constants'
import { dateMonthYear } from '@/lib/format'
import { toTool, type Tool } from '@/lib/techIcons'

type Media = typeof media.$inferSelect
type Profile = typeof profile.$inferSelect
type ProjectRow = typeof projects.$inferSelect

export type ProjectCardView = Pick<ProjectRow, 'slug' | 'title' | 'problem' | 'result' | 'previewKind'> & {
  /** Bulan dan tahun proyek, misalnya "Mei 2026". */
  date: string | null
  /** Nama kategori (dari tabel categories lewat category_id). */
  category: string
  technologies: Tool[]
  thumbnail: ImageView | null
}

export const published = eq(projects.status, 'published')
export const publishedFeatured = and(published, eq(projects.isFeatured, true))
export const projectOrder = [asc(projects.sortOrder), asc(projects.id)] as const

export const toPage = (value: number) => (Number.isInteger(value) && value > 0 ? value : 1)
export const pageInfo = (page: number, total: number) => ({ page, total, totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)) })

/** Kolom kartu proyek (nama kategori lewat left join categories). */
export const projectCardColumns = {
  id: projects.id,
  slug: projects.slug,
  title: projects.title,
  category: sql<string>`coalesce(${categories.name}, '')`,
  problem: projects.problem,
  result: projects.result,
  previewKind: projects.previewKind,
  thumbnailMediaId: projects.thumbnailMediaId,
  publishedAt: projects.publishedAt,
}

export const projectTechColumns = { projectId: projectTechnologies.projectId, name: technologies.name, slug: technologies.slug, devicon: technologies.devicon }

export function requireProfile(rows: Profile[]) {
  const row = rows[0]
  if (!row) throw new Error('Tabel profile masih kosong. Jalankan `npm run db:seed` (lihat schema.md §7).')
  return row
}

export function byId(rows: Media[]) {
  return new Map(rows.map(row => [row.id, row]))
}

export function toCards(
  rows: { id: number; slug: string; title: string; category: string; problem: string; result: string | null; previewKind: ProjectRow['previewKind']; thumbnailMediaId: number | null; publishedAt: Date | null }[],
  techRows: { projectId: number; name: string; devicon: string | null }[],
  mediaById: Map<number, Media>,
): ProjectCardView[] {
  return rows.map(({ id, thumbnailMediaId, publishedAt, ...project }) => ({
    ...project,
    date: dateMonthYear(publishedAt),
    technologies: techRows.filter(tech => tech.projectId === id).map(tech => toTool(tech.name, tech.devicon)),
    thumbnail: toImageView(thumbnailMediaId ? mediaById.get(thumbnailMediaId) : null, 800, project.title),
  }))
}

type SocialRow = typeof socialLinks.$inferSelect

/** Data dasar yang dipakai layout publik (navbar, footer, metadata). */
export type SiteView = Pick<Profile, 'name' | 'shortName' | 'role' | 'seoTitle' | 'seoDescription' | 'cvUrl' | 'isAvailable'> & {
  /** Tujuan tombol Hire Me; kosong = tombol menuju bagian kontak. */
  email: string | null
  footerSocials: Pick<SocialRow, 'platform' | 'label' | 'url'>[]
}
export const siteView = (row: Profile, socials: SocialRow[]): SiteView => ({
  name: row.name,
  shortName: row.shortName,
  role: row.role,
  seoTitle: row.seoTitle,
  seoDescription: row.seoDescription,
  cvUrl: row.cvUrl,
  isAvailable: row.isAvailable,
  email: socials.find(social => social.platform === 'email')?.url || null,
  footerSocials: socials.filter(social => social.showInFooter).map(({ platform, label, url }) => ({ platform, label, url })),
})
export const socialsQuery = (db: ReturnType<typeof getDb>) =>
  db.select().from(socialLinks).orderBy(asc(socialLinks.sortOrder), asc(socialLinks.id))
