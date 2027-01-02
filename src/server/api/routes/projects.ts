import { Hono } from 'hono'
import { count, eq, sql, type SQL } from 'drizzle-orm'
import type { BatchItem } from 'drizzle-orm/batch'
import { projectPatchSchema, projectSchema, type ProjectData } from '@/lib/validation'
import { toMonth } from '@/lib/format'
import { technologySlug } from '@/lib/slug'
import { getDb, type Db } from '../../db/client'
import { projectLinks, projectMedia, projects, projectTechnologies, technologies } from '../../db/schema'
import { removeUnusedMedia } from '../../media'
import { iconsForNew } from '../../technologyIcons'
import { getAdminProject, getAdminProjects } from '../../queries/admin'
import { ApiError, assertCategoryExists, notFound, paramId, runBatch, saveOrder, touch, uniqueSlug, validate } from '../helpers'

const app = new Hono()

/** Kolom tabel `projects` dari input form. */
function projectColumns(data: ProjectData) {
  const { technologies: _t, links: _l, media: _m, publishedMonth: _p, ...columns } = data
  return columns
}

/**
 * Tanggal yang tampil di kartu dan detail proyek. Bulan dari form dipakai bila diisi;
 * bila kosong, waktu pertama kali ditayangkan (FR-A07).
 */
function publishedDate(data: ProjectData, previous: Date | null = null) {
  if (data.publishedMonth && data.publishedMonth !== toMonth(previous)) return new Date(`${data.publishedMonth}-15T00:00:00Z`) // tengah bulan, aman di semua zona waktu
  return previous ?? (data.status === 'published' ? new Date() : null)
}

/** Semua gambar yang dipakai sebuah proyek. */
async function projectMediaIds(db: Db, id: number, thumbnailMediaId: number | null) {
  const rows = await db.select({ id: projectMedia.mediaId }).from(projectMedia).where(eq(projectMedia.projectId, id))
  return [thumbnailMediaId, ...rows.map(row => row.id)]
}

/** Statement untuk tautan, teknologi (termasuk teknologi baru), dan galeri satu proyek. */
function childStatements(db: Db, projectId: number | SQL, data: ProjectData, icons: Map<string, string | null>): BatchItem<'sqlite'>[] {
  const statements: BatchItem<'sqlite'>[] = []
  data.technologies.forEach(name => {
    statements.push(db.insert(technologies).values({ name, slug: technologySlug(name), devicon: icons.get(name) ?? null, showInMarquee: false, sortOrder: 999 }).onConflictDoNothing())
  })
  data.technologies.forEach((name, sortOrder) => {
    statements.push(db.insert(projectTechnologies).values({
      projectId,
      technologyId: sql`(select ${technologies.id} from ${technologies} where ${technologies.name} = ${name} or ${technologies.slug} = ${technologySlug(name)} order by ${technologies.name} = ${name} desc limit 1)`,
      sortOrder,
    }).onConflictDoNothing())
  })
  data.links.forEach((link, sortOrder) => {
    statements.push(db.insert(projectLinks).values({ projectId, ...link, sortOrder }))
  })
  data.media.forEach((item, sortOrder) => {
    statements.push(db.insert(projectMedia).values({ projectId, mediaId: item.mediaId, caption: item.caption, sortOrder }).onConflictDoNothing())
  })
  return statements
}

app.get('/', async c => c.json(await getAdminProjects()))

app.post('/', async c => {
  const data = await validate(c, projectSchema)
  const db = getDb()
  await assertCategoryExists(data.categoryId)
  const icons = await iconsForNew(db, data.technologies)
  const now = new Date()
  const slug = await uniqueSlug(projects, data.title)
  const projectId = sql`(select ${projects.id} from ${projects} where ${projects.slug} = ${slug})`
  await runBatch(db, [
    db.insert(projects).values({
      ...projectColumns(data),
      slug,
      // Proyek baru masuk di urutan terakhir.
      sortOrder: sql`(select coalesce(max(${projects.sortOrder}), -1) + 1 from ${projects})`,
      publishedAt: publishedDate(data),
      createdAt: now,
      updatedAt: now,
    }),
    ...childStatements(db, projectId, data, icons),
  ])
  const [created] = await db.select({ id: projects.id }).from(projects).where(eq(projects.slug, slug)).limit(1)
  return c.json({ id: created!.id }, 201)
})

app.patch('/reorder', async c => {
  await saveOrder(c, projects)
  return c.json({ ok: true })
})

app.get('/:id', async c => {
  const project = await getAdminProject(paramId(c))
  return project ? c.json(project) : notFound('Proyek')
})

app.put('/:id', async c => {
  const id = paramId(c)
  const data = await validate(c, projectSchema)
  const db = getDb()
  await assertCategoryExists(data.categoryId)
  const icons = await iconsForNew(db, data.technologies)
  const [existing] = await db.select({ slug: projects.slug, publishedAt: projects.publishedAt, thumbnailMediaId: projects.thumbnailMediaId })
    .from(projects).where(eq(projects.id, id)).limit(1)
  if (!existing) notFound('Proyek')
  const previousMedia = await projectMediaIds(db, id, existing.thumbnailMediaId)
  await runBatch(db, [
    db.update(projects).set({
      ...projectColumns(data),
      publishedAt: publishedDate(data, existing.publishedAt),
      ...touch(),
    }).where(eq(projects.id, id)),
    db.delete(projectTechnologies).where(eq(projectTechnologies.projectId, id)),
    db.delete(projectLinks).where(eq(projectLinks.projectId, id)),
    db.delete(projectMedia).where(eq(projectMedia.projectId, id)),
    ...childStatements(db, id, data, icons),
  ])
  await removeUnusedMedia(previousMedia)
  return c.json({ id })
})

/** Ubah sebagian dari tabel: status tayang dan unggulan. */
app.patch('/:id', async c => {
  const id = paramId(c)
  const data = await validate(c, projectPatchSchema)
  const db = getDb()
  const [[existing], [tech]] = await db.batch([
    db.select({ slug: projects.slug, publishedAt: projects.publishedAt }).from(projects).where(eq(projects.id, id)).limit(1),
    db.select({ total: count() }).from(projectTechnologies).where(eq(projectTechnologies.projectId, id)),
  ])
  if (!existing) notFound('Proyek')
  if (data.status === 'published' && !tech?.total) throw new ApiError(422, 'Isi minimal satu teknologi sebelum menayangkan proyek ini.')
  await db.update(projects).set({
    ...data,
    ...(data.status === 'published' && !existing.publishedAt ? { publishedAt: new Date() } : {}),
    ...touch(),
  }).where(eq(projects.id, id))
  return c.json({ ok: true })
})

/** Gambar proyek ikut dihapus, kecuali masih dipakai profil atau proyek lain. */
app.delete('/:id', async c => {
  const id = paramId(c)
  const db = getDb()
  const [project] = await db.select({ slug: projects.slug, thumbnailMediaId: projects.thumbnailMediaId }).from(projects).where(eq(projects.id, id)).limit(1)
  if (!project) notFound('Proyek')
  const previousMedia = await projectMediaIds(db, id, project.thumbnailMediaId)
  await db.delete(projects).where(eq(projects.id, id))
  await removeUnusedMedia(previousMedia)
  return c.json({ ok: true })
})

export default app
