import { asc, count, desc, eq, inArray, max } from 'drizzle-orm'
import { getDb } from '../db/client'
import { categories, credentials, media, profile, projectLinks, projectMedia, projects, projectTechnologies, skills, socialLinks, technologies, timelineEntries } from '../db/schema'
import { imageUrl } from '../cloudinary'

// Query baca untuk halaman dan API admin (tanpa filter status).

type MediaRow = typeof media.$inferSelect
export type AdminMedia = { id: number; publicId: string; url: string; alt: string | null; width: number | null; height: number | null }

export const toAdminMedia = (row: MediaRow): AdminMedia => ({
  id: row.id,
  publicId: row.publicId,
  url: imageUrl(row, 400),
  alt: row.alt,
  width: row.width,
  height: row.height,
})

export async function getDashboard() {
  const db = getDb()
  const [statusRows, credentialRows, recentProjects, recentCredentials, lastProfile] = await db.batch([
    db.select({ status: projects.status, value: count() }).from(projects).groupBy(projects.status),
    db.select({ value: count() }).from(credentials),
    db.select({ id: projects.id, title: projects.title, status: projects.status, updatedAt: projects.updatedAt })
      .from(projects).orderBy(desc(projects.updatedAt)).limit(5),
    db.select({ id: credentials.id, title: credentials.title, status: credentials.status, updatedAt: credentials.updatedAt })
      .from(credentials).orderBy(desc(credentials.updatedAt)).limit(5),
    db.select({ value: max(profile.updatedAt) }).from(profile),
  ])
  const byStatus = Object.fromEntries(statusRows.map(row => [row.status, row.value]))
  const recent = [
    ...recentProjects.map(item => ({ ...item, kind: 'project' as const, href: `/admin/projects/${item.id}` })),
    ...recentCredentials.map(item => ({ ...item, kind: 'credential' as const, href: `/admin/credentials/${item.id}` })),
  ].sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime()).slice(0, 6)
  const lastUpdated = [recent[0]?.updatedAt, lastProfile[0]?.value].filter((value): value is Date => value instanceof Date)
    .sort((a, b) => b.getTime() - a.getTime())[0] ?? null
  return {
    published: byStatus.published ?? 0,
    draft: byStatus.draft ?? 0,
    archived: byStatus.archived ?? 0,
    credentials: credentialRows[0]?.value ?? 0,
    lastUpdated,
    recent,
  }
}

export async function getAdminProjects() {
  return getDb().select({
    id: projects.id,
    slug: projects.slug,
    title: projects.title,
    status: projects.status,
    isFeatured: projects.isFeatured,
    sortOrder: projects.sortOrder,
    updatedAt: projects.updatedAt,
  }).from(projects).orderBy(desc(projects.updatedAt))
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

export async function getTechnologyNames() {
  const rows = await getDb().select({ name: technologies.name }).from(technologies).orderBy(asc(technologies.sortOrder), asc(technologies.name))
  return rows.map(row => row.name)
}

export async function getAdminCredentials() {
  const rows = await getDb().select({ credential: credentials, categoryName: categories.name }).from(credentials)
    .leftJoin(categories, eq(categories.id, credentials.categoryId))
    .orderBy(asc(credentials.sortOrder), asc(credentials.id))
  return rows.map(row => ({ ...row.credential, categoryName: row.categoryName }))
}

export async function getAdminCredential(id: number) {
  const [row] = await getDb().select().from(credentials).where(eq(credentials.id, id)).limit(1)
  return row ?? null
}

export async function getAdminProfile() {
  const db = getDb()
  const [row] = await db.select().from(profile).where(eq(profile.id, 1)).limit(1)
  if (!row) return null
  const ids = [row.photoMediaId, row.aboutPhotoMediaId].filter((id): id is number => typeof id === 'number')
  const mediaRows = ids.length ? await db.select().from(media).where(inArray(media.id, ids)) : []
  const find = (id: number | null) => {
    const found = mediaRows.find(item => item.id === id)
    return found ? toAdminMedia(found) : null
  }
  return { ...row, photo: find(row.photoMediaId), aboutPhoto: find(row.aboutPhotoMediaId) }
}

export const getAdminSocials = () => getDb().select().from(socialLinks).orderBy(asc(socialLinks.sortOrder), asc(socialLinks.id))
export const getAdminTimeline = () => getDb().select().from(timelineEntries).orderBy(asc(timelineEntries.sortOrder), asc(timelineEntries.id))
export const getAdminTechnologies = () => getDb().select().from(technologies).orderBy(asc(technologies.sortOrder), asc(technologies.id))
export const getAdminSkills = () => getDb().select().from(skills).orderBy(asc(skills.sortOrder), asc(skills.id))

/** Pilihan kategori untuk form proyek & sertifikat (satu tabel yang sama). */
export async function getProjectCategories() {
  return getDb().select({ id: categories.id, name: categories.name }).from(categories).orderBy(asc(categories.sortOrder), asc(categories.name))
}
export type CategoryOption = Awaited<ReturnType<typeof getProjectCategories>>[number]

export const getAdminCategories = () => getDb().select().from(categories).orderBy(asc(categories.sortOrder), asc(categories.id))
