// Data landing (Home, Work Gallery, About, Contact) dalam satu db.batch().

import { asc, desc, eq, or, sql } from 'drizzle-orm'
import { getDb } from '../../db/client'
import { categories, credentials, media, profile, projects, projectTechnologies, skills, socialLinks, technologies, timelineEntries } from '../../db/schema'
import { toImageView } from '../../cloudinary'
import { CERTIFICATE_LIMIT, GALLERY_LIMIT } from '@/lib/constants'
import { byId, projectCardColumns, projectOrder, projectTechColumns, publishedFeatured, requireProfile, siteView, toCards } from './shared'

export async function getLandingData() {
  const db = getDb()
  const [profileRows, socialRows, marqueeRows, projectRows, projectTechRows, mediaRows, timelineRows, skillRows, certificateRows] = await db.batch([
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
    db.select({ name: skills.name, detail: skills.detail }).from(skills).orderBy(asc(skills.sortOrder), asc(skills.id)),
    db.select({
      slug: credentials.slug, title: credentials.title, issuer: credentials.issuer, issuedYear: credentials.issuedYear,
      credentialUrl: credentials.credentialUrl,
    }).from(credentials).where(eq(credentials.status, 'published'))
      // Terbaru: tahun terbit, lalu yang paling akhir ditambahkan.
      .orderBy(desc(credentials.issuedYear), desc(credentials.id)).limit(CERTIFICATE_LIMIT),
  ])

  const profileRow = requireProfile(profileRows)
  const mediaById = byId(mediaRows)
  return {
    site: siteView(profileRow, socialRows),
    profile: {
      ...profileRow,
      aboutPhoto: toImageView(profileRow.aboutPhotoMediaId ? mediaById.get(profileRow.aboutPhotoMediaId) : null, 800, profileRow.name),
      photo: toImageView(profileRow.photoMediaId ? mediaById.get(profileRow.photoMediaId) : null, 800, profileRow.name),
    },
    socials: socialRows,
    marquee: marqueeRows,
    projects: toCards(projectRows, projectTechRows, mediaById),
    timeline: timelineRows,
    skills: skillRows,
    certificates: certificateRows,
  }
}
