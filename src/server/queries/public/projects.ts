// Daftar proyek (filter kategori + pagination) dan halaman detail proyek.

import { and, asc, count, eq, ne, sql } from 'drizzle-orm'
import { getDb } from '../../db/client'
import { categories, media, profile, projectLinks, projectMedia, projects, projectTechnologies, technologies } from '../../db/schema'
import { toImageView } from '../../cloudinary'
import { PAGE_SIZE } from '@/lib/constants'
import { byId, footerSocialsQuery, pageInfo, projectCardColumns, projectOrder, projectTechColumns, published, requireProfile, siteView, toCards, toPage } from './shared'

export async function getProjectsPage(categorySlug: string | null, requestedPage = 1) {
  const db = getDb()
  const page = toPage(requestedPage)
  const filter = categorySlug ? and(published, eq(categories.slug, categorySlug)) : published

  const [profileRows, footerRows, projectRows, projectTechRows, mediaRows, filterRows, totalRows] = await db.batch([
    db.select().from(profile).where(eq(profile.id, 1)).limit(1),
    footerSocialsQuery(db),
    db.select(projectCardColumns).from(projects).leftJoin(categories, eq(categories.id, projects.categoryId))
      .where(filter).orderBy(...projectOrder).limit(PAGE_SIZE).offset((page - 1) * PAGE_SIZE),
    db.select(projectTechColumns).from(projectTechnologies)
      .innerJoin(technologies, eq(technologies.id, projectTechnologies.technologyId))
      .innerJoin(projects, eq(projects.id, projectTechnologies.projectId))
      .where(published).orderBy(asc(projectTechnologies.sortOrder)),
    db.select().from(media).where(sql`${media.id} in (select ${projects.thumbnailMediaId} from ${projects} where ${projects.status} = 'published')`),
    // Hanya kategori yang punya proyek published.
    db.select({ name: categories.name, slug: categories.slug }).from(categories)
      .where(sql`exists (select 1 from ${projects} where ${projects.categoryId} = ${categories.id} and ${projects.status} = 'published')`)
      .orderBy(asc(categories.sortOrder), asc(categories.name)),
    db.select({ value: count() }).from(projects).leftJoin(categories, eq(categories.id, projects.categoryId)).where(filter),
  ])

  return {
    site: siteView(requireProfile(profileRows), footerRows),
    projects: toCards(projectRows, projectTechRows, byId(mediaRows)),
    filters: filterRows,
    ...pageInfo(page, totalRows[0]?.value ?? 0),
  }
}

/** `includeUnpublished` hanya untuk pratinjau di admin. */
export async function getProjectDetail(where: { slug: string } | { id: number }, includeUnpublished = false) {
  const db = getDb()
  const match = 'slug' in where ? eq(projects.slug, where.slug) : eq(projects.id, where.id)
  const [projectRow] = await db.select().from(projects).where(includeUnpublished ? match : and(match, published)).limit(1)
  if (!projectRow) return null

  const [profileRows, footerRows, linkRows, galleryRows, techRows, thumbnailRows, categoryRows, otherRows] = await db.batch([
    db.select().from(profile).where(eq(profile.id, 1)).limit(1),
    footerSocialsQuery(db),
    db.select().from(projectLinks).where(eq(projectLinks.projectId, projectRow.id)).orderBy(asc(projectLinks.sortOrder), asc(projectLinks.id)),
    db.select({ caption: projectMedia.caption, media }).from(projectMedia)
      .innerJoin(media, eq(media.id, projectMedia.mediaId))
      .where(eq(projectMedia.projectId, projectRow.id)).orderBy(asc(projectMedia.sortOrder)),
    db.select({ name: technologies.name, slug: technologies.slug, devicon: technologies.devicon }).from(projectTechnologies)
      .innerJoin(technologies, eq(technologies.id, projectTechnologies.technologyId))
      .where(eq(projectTechnologies.projectId, projectRow.id)).orderBy(asc(projectTechnologies.sortOrder)),
    db.select().from(media).where(eq(media.id, projectRow.thumbnailMediaId ?? -1)).limit(1),
    db.select({ name: categories.name, slug: categories.slug }).from(categories).where(eq(categories.id, projectRow.categoryId ?? -1)).limit(1),
    db.select({ slug: projects.slug, title: projects.title, category: sql<string>`coalesce(${categories.name}, '')` }).from(projects)
      .leftJoin(categories, eq(categories.id, projects.categoryId))
      .where(and(published, ne(projects.id, projectRow.id))).orderBy(...projectOrder).limit(3),
  ])

  return {
    site: siteView(requireProfile(profileRows), footerRows),
    project: { ...projectRow, category: categoryRows[0]?.name ?? '' },
    categorySlug: categoryRows[0]?.slug ?? null,
    others: otherRows,
    links: linkRows,
    technologies: techRows,
    thumbnail: toImageView(thumbnailRows[0], 1200, projectRow.title),
    gallery: galleryRows.map((row, index) => {
      const alt = row.caption || `${projectRow.title}, gambar ${index + 1}`
      return { caption: row.caption, image: toImageView(row.media, 800, alt)!, full: toImageView(row.media, 1600, alt)! }
    }),
  }
}
