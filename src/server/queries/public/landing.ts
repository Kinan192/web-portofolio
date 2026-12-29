// Data landing (Home, Work Gallery, About, Contact) dalam satu db.batch().

import { asc, count, eq, or, sql } from 'drizzle-orm'
import { getDb } from '../../db/client'
import { categories, credentials, media, profile, projects, projectTechnologies, skills, socialLinks, technologies, timelineEntries } from '../../db/schema'
import { toImageView } from '../../cloudinary'
import { GALLERY_LIMIT } from '@/lib/constants'
import { byId, projectCardColumns, projectOrder, projectTechColumns, published, publishedFeatured, requireProfile, siteView, toCards } from './shared'

export async function getLandingData() {
  const db = getDb()
  const [profileRows, socialRows, marqueeRows, projectRows, projectTechRows, mediaRows, timelineRows, credentialCount, skillRows, projectCount, techCount] = await db.batch([
    db.select().from(profile).where(eq(profile.id, 1)).limit(1),
    db.select().from(socialLinks).orderBy(asc(socialLinks.sortOrder), asc(socialLinks.id)),
    db.select({ name: technologies.name, devicon: technologies.devicon }).from(technologies)
      .where(eq(technologies.showInMarquee, true)).orderBy(asc(technologies.sortOrder), asc(technologies.id)),
    db.select(projectCardColumns).from(projects).leftJoin(categories, eq(categories.id, projects.categoryId))
      .where(publishedFeatured).orderBy(...projectOrder).limit(GALLERY_LIMIT),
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
    // Angka di strip About dihitung otomatis supaya tidak perlu dirawat manual.
    db.select({ value: count() }).from(projects).where(published),
    db.select({ value: sql<number>`count(distinct ${projectTechnologies.technologyId})` }).from(projectTechnologies)
      .innerJoin(projects, eq(projects.id, projectTechnologies.projectId)).where(published),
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
    stats: {
      projects: projectCount[0]?.value ?? 0,
      credentials: credentialCount[0]?.value ?? 0,
      technologies: Number(techCount[0]?.value ?? 0),
    },
  }
}
