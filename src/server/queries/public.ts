import { and, asc, count, desc, eq, exists, isNotNull, or, sql } from 'drizzle-orm'
import { getDb } from '../db/client'
import { credentials, media, profile, projectLinks, projectMedia, projects, projectTechnologies, skills, socialLinks, technologies, timelineEntries } from '../db/schema'
import { toImageView, type ImageView } from '../cloudinary'

// Query baca untuk halaman publik. Semuanya memfilter `status = 'published'` dan
// digabung dengan `db.batch()` supaya satu render cukup satu round-trip ke D1.

type Media = typeof media.$inferSelect
type Profile = typeof profile.$inferSelect
type ProjectRow = typeof projects.$inferSelect

export type ProjectCardView = Pick<ProjectRow, 'slug' | 'title' | 'category' | 'problem' | 'previewKind'> & {
  technologies: string[]
  thumbnail: ImageView | null
}

const published = eq(projects.status, 'published')
const publishedFeatured = and(published, eq(projects.isFeatured, true))
const projectOrder = [asc(projects.sortOrder), asc(projects.id)] as const

const projectCardColumns = {
  id: projects.id,
  slug: projects.slug,
  title: projects.title,
  category: projects.category,
  problem: projects.problem,
  previewKind: projects.previewKind,
  thumbnailMediaId: projects.thumbnailMediaId,
}

const projectTechColumns = { projectId: projectTechnologies.projectId, name: technologies.name, slug: technologies.slug }

function requireProfile(rows: Profile[]) {
  const row = rows[0]
  if (!row) throw new Error('Tabel profile masih kosong. Jalankan `bun run seed:local` (lihat schema.md §7).')
  return row
}

function byId(rows: Media[]) {
  return new Map(rows.map(row => [row.id, row]))
}

function toCards(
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
const siteView = (row: Profile, socials: SocialRow[]): SiteView => ({
  name: row.name,
  shortName: row.shortName,
  role: row.role,
  seoTitle: row.seoTitle,
  seoDescription: row.seoDescription,
  cvUrl: row.cvUrl,
  isAvailable: row.isAvailable,
  footerSocials: socials.filter(social => social.showInFooter).map(({ platform, label, url }) => ({ platform, label, url })),
})
const footerSocialsQuery = (db: ReturnType<typeof getDb>) =>
  db.select().from(socialLinks).where(eq(socialLinks.showInFooter, true)).orderBy(asc(socialLinks.sortOrder), asc(socialLinks.id))

export async function getLandingData() {
  const db = getDb()
  const [profileRows, socialRows, marqueeRows, projectRows, projectTechRows, mediaRows, timelineRows, credentialCount, skillRows] = await db.batch([
    db.select().from(profile).where(eq(profile.id, 1)).limit(1),
    db.select().from(socialLinks).orderBy(asc(socialLinks.sortOrder), asc(socialLinks.id)),
    db.select({ name: technologies.name, devicon: technologies.devicon }).from(technologies)
      .where(eq(technologies.showInMarquee, true)).orderBy(asc(technologies.sortOrder), asc(technologies.id)),
    db.select(projectCardColumns).from(projects).where(publishedFeatured).orderBy(...projectOrder),
    db.select(projectTechColumns).from(projectTechnologies)
      .innerJoin(technologies, eq(technologies.id, projectTechnologies.technologyId))
      .innerJoin(projects, eq(projects.id, projectTechnologies.projectId))
      .where(publishedFeatured).orderBy(asc(projectTechnologies.sortOrder)),
    db.select().from(media).where(or(
      sql`${media.id} in (select ${profile.photoMediaId} from ${profile})`,
      sql`${media.id} in (select ${profile.aboutPhotoMediaId} from ${profile})`,
      sql`${media.id} in (select ${projects.thumbnailMediaId} from ${projects} where ${projects.status} = 'published' and ${projects.isFeatured} = 1)`,
    )),
    db.select().from(timelineEntries).orderBy(asc(timelineEntries.sortOrder), asc(timelineEntries.id)),
    db.select({ value: count() }).from(credentials).where(eq(credentials.status, 'published')),
    db.select({ name: skills.name, detail: skills.detail }).from(skills).orderBy(asc(skills.sortOrder), asc(skills.id)),
  ])

  const profileRow = requireProfile(profileRows)
  const mediaById = byId(mediaRows)
  return {
    site: siteView(profileRow, socialRows),
    profile: {
      ...profileRow,
      photo: toImageView(profileRow.photoMediaId ? mediaById.get(profileRow.photoMediaId) : null, 800, profileRow.name),
      aboutPhoto: toImageView(profileRow.aboutPhotoMediaId ? mediaById.get(profileRow.aboutPhotoMediaId) : null, 800, profileRow.name),
    },
    socials: socialRows,
    marquee: marqueeRows,
    projects: toCards(projectRows, projectTechRows, mediaById),
    timeline: timelineRows,
    skills: skillRows,
    credentialCount: credentialCount[0]?.value ?? 0,
  }
}

export async function getProjectsPage(techSlug: string | null) {
  const db = getDb()
  const hasTech = (slug: string) => exists(
    db.select({ one: sql`1` }).from(projectTechnologies)
      .innerJoin(technologies, eq(technologies.id, projectTechnologies.technologyId))
      .where(and(eq(projectTechnologies.projectId, projects.id), eq(technologies.slug, slug))),
  )
  const filter = techSlug ? and(published, hasTech(techSlug)) : published

  const [profileRows, footerRows, projectRows, projectTechRows, mediaRows, filterRows] = await db.batch([
    db.select().from(profile).where(eq(profile.id, 1)).limit(1),
    footerSocialsQuery(db),
    db.select(projectCardColumns).from(projects).where(filter).orderBy(...projectOrder),
    db.select(projectTechColumns).from(projectTechnologies)
      .innerJoin(technologies, eq(technologies.id, projectTechnologies.technologyId))
      .innerJoin(projects, eq(projects.id, projectTechnologies.projectId))
      .where(published).orderBy(asc(projectTechnologies.sortOrder)),
    db.select().from(media).where(sql`${media.id} in (select ${projects.thumbnailMediaId} from ${projects} where ${projects.status} = 'published')`),
    db.selectDistinct({ name: technologies.name, slug: technologies.slug, sortOrder: technologies.sortOrder }).from(technologies)
      .innerJoin(projectTechnologies, eq(projectTechnologies.technologyId, technologies.id))
      .innerJoin(projects, eq(projects.id, projectTechnologies.projectId))
      .where(published).orderBy(asc(technologies.sortOrder), asc(technologies.name)),
  ])

  return {
    site: siteView(requireProfile(profileRows), footerRows),
    projects: toCards(projectRows, projectTechRows, byId(mediaRows)),
    filters: filterRows.map(({ name, slug }) => ({ name, slug })),
  }
}

/** `includeUnpublished` hanya untuk pratinjau di admin. */
export async function getProjectDetail(where: { slug: string } | { id: number }, includeUnpublished = false) {
  const db = getDb()
  const match = 'slug' in where ? eq(projects.slug, where.slug) : eq(projects.id, where.id)
  const [projectRow] = await db.select().from(projects).where(includeUnpublished ? match : and(match, published)).limit(1)
  if (!projectRow) return null

  const [profileRows, footerRows, linkRows, galleryRows, techRows, thumbnailRows] = await db.batch([
    db.select().from(profile).where(eq(profile.id, 1)).limit(1),
    footerSocialsQuery(db),
    db.select().from(projectLinks).where(eq(projectLinks.projectId, projectRow.id)).orderBy(asc(projectLinks.sortOrder), asc(projectLinks.id)),
    db.select({ caption: projectMedia.caption, media }).from(projectMedia)
      .innerJoin(media, eq(media.id, projectMedia.mediaId))
      .where(eq(projectMedia.projectId, projectRow.id)).orderBy(asc(projectMedia.sortOrder)),
    db.select({ name: technologies.name, slug: technologies.slug }).from(projectTechnologies)
      .innerJoin(technologies, eq(technologies.id, projectTechnologies.technologyId))
      .where(eq(projectTechnologies.projectId, projectRow.id)).orderBy(asc(projectTechnologies.sortOrder)),
    db.select().from(media).where(eq(media.id, projectRow.thumbnailMediaId ?? -1)).limit(1),
  ])

  return {
    site: siteView(requireProfile(profileRows), footerRows),
    project: projectRow,
    links: linkRows,
    technologies: techRows,
    thumbnail: toImageView(thumbnailRows[0], 1200, projectRow.title),
    gallery: galleryRows.map(row => ({
      caption: row.caption,
      image: toImageView(row.media, 800, row.caption ?? '')!,
      full: toImageView(row.media, 1600, row.caption ?? '')!,
    })),
  }
}

export async function getCredentialsPage() {
  const db = getDb()
  const [profileRows, footerRows, rows] = await db.batch([
    db.select().from(profile).where(eq(profile.id, 1)).limit(1),
    footerSocialsQuery(db),
    db.select().from(credentials).where(eq(credentials.status, 'published'))
      .orderBy(asc(credentials.sortOrder), desc(credentials.issuedYear), asc(credentials.id)),
  ])
  return { site: siteView(requireProfile(profileRows), footerRows), credentials: rows }
}

export async function getCredentialDetail(slug: string) {
  const db = getDb()
  const [profileRows, footerRows, rows] = await db.batch([
    db.select().from(profile).where(eq(profile.id, 1)).limit(1),
    footerSocialsQuery(db),
    db.select().from(credentials)
      .where(and(eq(credentials.slug, slug), eq(credentials.status, 'published'), isNotNull(credentials.summary)))
      .limit(1),
  ])
  const credential = rows[0]
  if (!credential?.summary) return null
  return { site: siteView(requireProfile(profileRows), footerRows), credential }
}

/** Semua URL publik, dipakai untuk purge cache setelah admin menulis data. */
export async function getPublicPaths() {
  const db = getDb()
  const [projectRows, techRows, credentialRows] = await db.batch([
    db.select({ slug: projects.slug }).from(projects).where(published),
    db.select({ slug: technologies.slug }).from(technologies),
    db.select({ slug: credentials.slug }).from(credentials).where(and(eq(credentials.status, 'published'), isNotNull(credentials.summary))),
  ])
  return {
    projects: projectRows.map(row => `/projects/${row.slug}`),
    techFilters: techRows.map(row => `/projects?tech=${encodeURIComponent(row.slug)}`),
    credentials: credentialRows.map(row => `/certifications/${row.slug}`),
  }
}

