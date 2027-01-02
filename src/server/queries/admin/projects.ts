// Proyek untuk tabel dan form admin (semua status).
import { asc, eq } from 'drizzle-orm'
import { getDb } from '../../db/client'
import { categories, media, projectLinks, projectMedia, projects, projectTechnologies, technologies } from '../../db/schema'
import { imageUrl } from '../../cloudinary'
import { toTool } from '@/lib/techIcons'
import { toAdminMedia } from './media'

/** Diurutkan seperti di situs (sort_order). */
export async function getAdminProjects() {
  const db = getDb()
  const rows = await db.select({
    id: projects.id,
    slug: projects.slug,
    title: projects.title,
    status: projects.status,
    isFeatured: projects.isFeatured,
    previewKind: projects.previewKind,
    sortOrder: projects.sortOrder,
    updatedAt: projects.updatedAt,
    publishedAt: projects.publishedAt,
    category: categories.name,
    thumbnail: media,
  }).from(projects)
    .leftJoin(categories, eq(categories.id, projects.categoryId))
    .leftJoin(media, eq(media.id, projects.thumbnailMediaId))
    .orderBy(asc(projects.sortOrder), asc(projects.id))
  const techRows = await db.select({ projectId: projectTechnologies.projectId, name: technologies.name, devicon: technologies.devicon })
    .from(projectTechnologies).innerJoin(technologies, eq(technologies.id, projectTechnologies.technologyId))
    .orderBy(asc(projectTechnologies.sortOrder))
  return rows.map(row => ({
    ...row,
    thumbnail: row.thumbnail ? imageUrl(row.thumbnail, 400) : null,
    tools: techRows.filter(tech => tech.projectId === row.id).map(tech => toTool(tech.name, tech.devicon)),
  }))
}
export type AdminProjectRow = Awaited<ReturnType<typeof getAdminProjects>>[number]

export async function getAdminProject(id: number) {
  const db = getDb()
  const [projectRows, linkRows, techRows, galleryRows] = await db.batch([
    db.select().from(projects).where(eq(projects.id, id)).limit(1),
    db.select().from(projectLinks).where(eq(projectLinks.projectId, id)).orderBy(asc(projectLinks.sortOrder), asc(projectLinks.id)),
    db.select({ name: technologies.name }).from(projectTechnologies)
      .innerJoin(technologies, eq(technologies.id, projectTechnologies.technologyId))
      .where(eq(projectTechnologies.projectId, id)).orderBy(asc(projectTechnologies.sortOrder)),
    db.select({ caption: projectMedia.caption, media }).from(projectMedia)
      .innerJoin(media, eq(media.id, projectMedia.mediaId))
      .where(eq(projectMedia.projectId, id)).orderBy(asc(projectMedia.sortOrder)),
  ])
  const project = projectRows[0]
  if (!project) return null
  const [thumbnail] = project.thumbnailMediaId
    ? await db.select().from(media).where(eq(media.id, project.thumbnailMediaId)).limit(1)
    : []
  return {
    ...project,
    technologies: techRows.map(row => row.name),
    links: linkRows.map(({ type, label, url }) => ({ type, label, url })),
    media: galleryRows.map(row => ({ mediaId: row.media.id, caption: row.caption, media: toAdminMedia(row.media) })),
    thumbnail: thumbnail ? toAdminMedia(thumbnail) : null,
  }
}
export type AdminProject = NonNullable<Awaited<ReturnType<typeof getAdminProject>>>
