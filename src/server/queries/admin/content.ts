// Data menu admin selain proyek: profil, sertifikat, kategori, sosial, timeline, teknologi, skill.
import { asc, count, eq, inArray } from 'drizzle-orm'
import { monthYear } from '@/lib/format'
import { getDb } from '../../db/client'
import { categories, credentials, media, profile, projects, projectTechnologies, skills, socialLinks, technologies, timelineEntries } from '../../db/schema'
import { toAdminMedia } from './media'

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

export async function getAdminCredentials() {
  const rows = await getDb().select({ credential: credentials, categoryName: categories.name, image: media }).from(credentials)
    .leftJoin(categories, eq(categories.id, credentials.categoryId))
    .leftJoin(media, eq(media.id, credentials.imageMediaId))
    .orderBy(asc(credentials.sortOrder), asc(credentials.id))
  return rows.map(row => ({ ...row.credential, categoryName: row.categoryName, issued: monthYear(row.credential.issuedYear, row.credential.issuedMonth), thumbnail: row.image ? toAdminMedia(row.image).url : null }))
}

export async function getAdminCredential(id: number) {
  const [row] = await getDb().select({ credential: credentials, image: media }).from(credentials)
    .leftJoin(media, eq(media.id, credentials.imageMediaId))
    .where(eq(credentials.id, id)).limit(1)
  return row ? { ...row.credential, image: row.image ? toAdminMedia(row.image) : null } : null
}

/** Jumlah baris per id, untuk kolom "dipakai" di tabel. */
const toCounts = (rows: { id: number | null; total: number }[]) => new Map(rows.map(row => [row.id, row.total]))

/** Kategori beserta jumlah proyek dan sertifikat yang memakainya. */
export async function getAdminCategories() {
  const db = getDb()
  const [rows, projectRows, credentialRows] = await db.batch([
    db.select().from(categories).orderBy(asc(categories.sortOrder), asc(categories.id)),
    db.select({ id: projects.categoryId, total: count() }).from(projects).groupBy(projects.categoryId),
    db.select({ id: credentials.categoryId, total: count() }).from(credentials).groupBy(credentials.categoryId),
  ])
  const byProject = toCounts(projectRows)
  const byCredential = toCounts(credentialRows)
  return rows.map(row => ({ ...row, projectCount: byProject.get(row.id) ?? 0, credentialCount: byCredential.get(row.id) ?? 0 }))
}

/** Teknologi beserta jumlah proyek yang memakainya. */
export async function getAdminTechnologies() {
  const db = getDb()
  const [rows, usage] = await db.batch([
    db.select().from(technologies).orderBy(asc(technologies.sortOrder), asc(technologies.id)),
    db.select({ id: projectTechnologies.technologyId, total: count() }).from(projectTechnologies).groupBy(projectTechnologies.technologyId),
  ])
  const byTechnology = toCounts(usage)
  return rows.map(row => ({ ...row, projectCount: byTechnology.get(row.id) ?? 0 }))
}

export const getAdminSocials = () => getDb().select().from(socialLinks).orderBy(asc(socialLinks.sortOrder), asc(socialLinks.id))
export const getAdminTimeline = () => getDb().select().from(timelineEntries).orderBy(asc(timelineEntries.sortOrder), asc(timelineEntries.id))
export const getAdminSkills = () => getDb().select().from(skills).orderBy(asc(skills.sortOrder), asc(skills.id))

/** Pilihan kategori untuk form proyek dan sertifikat. */
export const getCategoryOptions = () =>
  getDb().select({ id: categories.id, name: categories.name }).from(categories).orderBy(asc(categories.sortOrder), asc(categories.name))
export type CategoryOption = Awaited<ReturnType<typeof getCategoryOptions>>[number]

export async function getTechnologyNames() {
  const rows = await getDb().select({ name: technologies.name }).from(technologies).orderBy(asc(technologies.sortOrder), asc(technologies.name))
  return rows.map(row => row.name)
}
