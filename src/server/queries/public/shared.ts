// Helper bersama query publik: filter published, kolom kartu, data layout (SiteView), pagination.

import { and, asc, eq, sql } from 'drizzle-orm'
import { getDb } from '../../db/client'
import { categories, media, profile, projects, projectTechnologies, socialLinks, technologies } from '../../db/schema'
import { toImageView, type ImageView } from '../../cloudinary'
import { PAGE_SIZE } from '@/lib/constants'

type Media = typeof media.$inferSelect
type Profile = typeof profile.$inferSelect
type ProjectRow = typeof projects.$inferSelect

export type ProjectCardView = Pick<ProjectRow, 'slug' | 'title' | 'problem' | 'previewKind'> & {
  /** Nama kategori (dari tabel categories lewat category_id). */
  category: string
  technologies: string[]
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
  previewKind: projects.previewKind,
  thumbnailMediaId: projects.thumbnailMediaId,
}

export const projectTechColumns = { projectId: projectTechnologies.projectId, name: technologies.name, slug: technologies.slug }

export function requireProfile(rows: Profile[]) {
  const row = rows[0]
  if (!row) throw new Error('Tabel profile masih kosong. Jalankan `bun run seed:local` (lihat schema.md §7).')
  return row
}

export function byId(rows: Media[]) {
  return new Map(rows.map(row => [row.id, row]))
}

export function toCards(
  rows: { id: number; slug: string; title: string; category: string; problem: string; previewKind: ProjectRow['previewKind']; thumbnailMediaId: number | null }[],
  techRows: { projectId: number; name: string }[],
  mediaById: Map<number, Media>,
): ProjectCardView[] {
  return rows.map(({ id, thumbnailMediaId, ...project }) => ({
    ...project,
    technologies: techRows.filter(tech => tech.projectId === id).map(tech => tech.name),
    thumbnail: toImageView(thumbnailMediaId ? mediaById.get(thumbnailMediaId) : null, 800, project.title),
  }))
}

type SocialRow = typeof socialLinks.$inferSelect

/** Data dasar yang dipakai layout publik (navbar, footer, metadata). */
export type SiteView = Pick<Profile, 'name' | 'shortName' | 'role' | 'seoTitle' | 'seoDescription' | 'cvUrl' | 'isAvailable'> & {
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
  footerSocials: socials.filter(social => social.showInFooter).map(({ platform, label, url }) => ({ platform, label, url })),
})
export const footerSocialsQuery = (db: ReturnType<typeof getDb>) =>
  db.select().from(socialLinks).where(eq(socialLinks.showInFooter, true)).orderBy(asc(socialLinks.sortOrder), asc(socialLinks.id))
