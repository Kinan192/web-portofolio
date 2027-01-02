// Data yang dipakai kerangka dashboard di semua halaman: pemilik, jumlah per menu, dan indeks pencarian.
import { asc, count, eq } from 'drizzle-orm'
import { getDb } from '../../db/client'
import { categories, credentials, media, profile, projects, skills, socialLinks, technologies, timelineEntries } from '../../db/schema'
import { imageUrl } from '../../cloudinary'

export async function getShell() {
  const db = getDb()
  const total = (table: Parameters<ReturnType<typeof db.select>['from']>[0]) => db.select({ total: count() }).from(table)
  const [owners, photos, ...counts] = await db.batch([
    db.select({ name: profile.heroName }).from(profile).limit(1),
    db.select({ photo: media }).from(media).innerJoin(profile, eq(profile.photoMediaId, media.id)).limit(1),
    total(projects), total(credentials), total(categories), total(timelineEntries), total(skills), total(technologies), total(socialLinks),
  ])
  const [projectTotal, credentialTotal, categoryTotal, timelineTotal, skillTotal, technologyTotal, socialTotal] = counts.map(rows => rows[0]?.total ?? 0)
  return {
    name: owners[0]?.name ?? 'Admin',
    photo: photos[0] ? imageUrl(photos[0].photo, 400) : null,
    counts: {
      '/admin/projects': projectTotal,
      '/admin/credentials': credentialTotal,
      '/admin/categories': categoryTotal,
      '/admin/timeline': timelineTotal,
      '/admin/skills': skillTotal,
      '/admin/technologies': technologyTotal,
      '/admin/socials': socialTotal,
    } as Record<string, number | undefined>,
  }
}

export type SearchItem = { title: string; kind: string; href: string }

/** Semua isi yang bisa dibuka dari kotak cari. Disaring di browser karena jumlahnya kecil. */
export async function getSearchIndex(): Promise<SearchItem[]> {
  const db = getDb()
  const [projectRows, credentialRows, timelineRows, skillRows, technologyRows, categoryRows, socialRows] = await db.batch([
    db.select({ id: projects.id, title: projects.title }).from(projects).orderBy(asc(projects.sortOrder)),
    db.select({ id: credentials.id, title: credentials.title }).from(credentials).orderBy(asc(credentials.sortOrder)),
    db.select({ id: timelineEntries.id, title: timelineEntries.title }).from(timelineEntries).orderBy(asc(timelineEntries.sortOrder)),
    db.select({ id: skills.id, title: skills.name }).from(skills).orderBy(asc(skills.sortOrder)),
    db.select({ id: technologies.id, title: technologies.name }).from(technologies).orderBy(asc(technologies.sortOrder)),
    db.select({ id: categories.id, title: categories.name }).from(categories).orderBy(asc(categories.sortOrder)),
    db.select({ id: socialLinks.id, title: socialLinks.label }).from(socialLinks).orderBy(asc(socialLinks.sortOrder)),
  ])
  const list = (rows: { id: number; title: string }[], kind: string, href: (id: number) => string) => rows.map(row => ({ title: row.title, kind, href: href(row.id) }))
  return [
    ...list(projectRows, 'Proyek', id => `/admin/projects/${id}`),
    ...list(credentialRows, 'Sertifikat', id => `/admin/credentials/${id}`),
    ...list(timelineRows, 'Pengalaman', id => `/admin/timeline?ubah=${id}`),
    ...list(skillRows, 'Skill', id => `/admin/skills?ubah=${id}`),
    ...list(technologyRows, 'Teknologi', id => `/admin/technologies?ubah=${id}`),
    ...list(categoryRows, 'Kategori', id => `/admin/categories?ubah=${id}`),
    ...list(socialRows, 'Kontak', id => `/admin/socials?ubah=${id}`),
  ]
}
