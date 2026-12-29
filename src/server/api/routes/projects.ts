import { Hono } from 'hono'
import { and, eq, inArray, ne, sql, type SQL } from 'drizzle-orm'
import type { BatchItem } from 'drizzle-orm/batch'
import { z } from 'zod'
import { projectSchema, reorderSchema, type ProjectData } from '@/lib/validation'
import { slugify } from '@/lib/slug'
import { getDb, type Db } from '../../db/client'
import { media, profile, projectLinks, projectMedia, projects, projectTechnologies, technologies } from '../../db/schema'
import { destroyAsset } from '../../cloudinary'
import { getAdminProject, getAdminProjects } from '../../queries/admin'
import { ApiError, assertCategoryExists, notFound, paramId, purge, touch, uniqueViolation, validate } from '../helpers'

const app = new Hono()

/** Kolom tabel `projects` dari input form. */
function projectColumns(data: ProjectData) {
  const { technologies: _t, links: _l, media: _m, ...columns } = data
  return columns
}

/** Statement untuk tautan, teknologi (termasuk teknologi baru), dan galeri satu proyek. */
function childStatements(db: Db, projectId: number | SQL, data: ProjectData): BatchItem<'sqlite'>[] {
  const statements: BatchItem<'sqlite'>[] = []
  data.technologies.forEach(name => {
    const slug = slugify(name) || `tech-${crypto.randomUUID().slice(0, 8)}`
    statements.push(db.insert(technologies).values({ name, slug, showInMarquee: false, sortOrder: 999 }).onConflictDoNothing())
  })
  data.technologies.forEach((name, sortOrder) => {
    const slug = slugify(name)
    statements.push(db.insert(projectTechnologies).values({
      projectId,
      technologyId: sql`(select ${technologies.id} from ${technologies} where ${technologies.name} = ${name} or ${technologies.slug} = ${slug} limit 1)`,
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

async function runBatch(db: Db, statements: BatchItem<'sqlite'>[]) {
  try {
    await db.batch(statements as [BatchItem<'sqlite'>, ...BatchItem<'sqlite'>[]])
  } catch (error) {
    throw uniqueViolation(error) ?? error
  }
}

app.get('/', async c => c.json(await getAdminProjects()))

app.post('/', async c => {
  const data = await validate(c, projectSchema)
  const db = getDb()
  await assertCategoryExists(data.categoryId)
  const now = new Date()
  const projectId = sql`(select ${projects.id} from ${projects} where ${projects.slug} = ${data.slug})`
  await runBatch(db, [
    db.insert(projects).values({
      ...projectColumns(data),
      // Proyek baru masuk di urutan terakhir.
      sortOrder: sql`(select coalesce(max(${projects.sortOrder}), -1) + 1 from ${projects})`,
      publishedAt: data.status === 'published' ? now : null,
      createdAt: now,
      updatedAt: now,
    }),
    ...childStatements(db, projectId, data),
  ])
  const [created] = await db.select({ id: projects.id }).from(projects).where(eq(projects.slug, data.slug)).limit(1)
  await purge(c, 'projects')
  return c.json({ id: created!.id }, 201)
})

app.patch('/reorder', async c => {
  const items = await validate(c, reorderSchema)
  const db = getDb()
  if (items.length) {
    await runBatch(db, items.map(item => db.update(projects).set({ sortOrder: item.sortOrder }).where(eq(projects.id, item.id))))
  }
  await purge(c, 'projects')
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
  const [existing] = await db.select({ slug: projects.slug, publishedAt: projects.publishedAt }).from(projects).where(eq(projects.id, id)).limit(1)
  if (!existing) notFound('Proyek')
  await runBatch(db, [
    db.update(projects).set({
      ...projectColumns(data),
      // Waktu publikasi pertama disimpan sekali saja (FR-A07).
      publishedAt: existing.publishedAt ?? (data.status === 'published' ? new Date() : null),
      ...touch(),
    }).where(eq(projects.id, id)),
    db.delete(projectTechnologies).where(eq(projectTechnologies.projectId, id)),
    db.delete(projectLinks).where(eq(projectLinks.projectId, id)),
    db.delete(projectMedia).where(eq(projectMedia.projectId, id)),
    ...childStatements(db, id, data),
  ])
  await purge(c, 'projects', [`/projects/${existing.slug}`, `/projects/${data.slug}`])
  return c.json({ id })
})

/** Ubah sebagian: dipakai toggle featured di tabel. */
app.patch('/:id', async c => {
  const id = paramId(c)
  const data = await validate(c, z.object({ isFeatured: z.boolean() }))
  const db = getDb()
  const [updated] = await db.update(projects).set({ isFeatured: data.isFeatured, ...touch() }).where(eq(projects.id, id)).returning({ id: projects.id })
  if (!updated) notFound('Proyek')
  await purge(c, 'landing')
  return c.json({ ok: true })
})

app.delete('/:id', async c => {
  const id = paramId(c)
  const db = getDb()
  const [project] = await db.select({ slug: projects.slug, thumbnailMediaId: projects.thumbnailMediaId }).from(projects).where(eq(projects.id, id)).limit(1)
  if (!project) notFound('Proyek')

  // Gambar proyek ikut dihapus, kecuali masih dipakai profil atau proyek lain.
  const gallery = await db.select({ mediaId: projectMedia.mediaId }).from(projectMedia).where(eq(projectMedia.projectId, id))
  const candidateIds = [...new Set([project.thumbnailMediaId, ...gallery.map(row => row.mediaId)].filter((value): value is number => typeof value === 'number'))]
  let deletable: { id: number; publicId: string }[] = []
  if (candidateIds.length) {
    const [usedByProfile, usedByOtherThumbnails, usedByOtherGalleries] = await db.batch([
      db.select({ a: profile.photoMediaId, b: profile.aboutPhotoMediaId }).from(profile),
      db.select({ id: projects.thumbnailMediaId }).from(projects).where(and(ne(projects.id, id), inArray(projects.thumbnailMediaId, candidateIds))),
      db.select({ id: projectMedia.mediaId }).from(projectMedia).where(and(ne(projectMedia.projectId, id), inArray(projectMedia.mediaId, candidateIds))),
    ])
    const used = new Set<number | null>([
      ...usedByProfile.flatMap(row => [row.a, row.b]),
      ...usedByOtherThumbnails.map(row => row.id),
      ...usedByOtherGalleries.map(row => row.id),
    ])
    const ids = candidateIds.filter(mediaId => !used.has(mediaId))
    deletable = ids.length ? await db.select({ id: media.id, publicId: media.publicId }).from(media).where(inArray(media.id, ids)) : []
  }

  const results = await Promise.allSettled(deletable.map(item => destroyAsset(item.publicId)))
  if (results.some(result => result.status === 'rejected')) {
    throw new ApiError(502, 'Gagal menghapus gambar di Cloudinary. Proyek belum dihapus, coba lagi.')
  }
  await runBatch(db, [
    db.delete(projects).where(eq(projects.id, id)),
    ...(deletable.length ? [db.delete(media).where(inArray(media.id, deletable.map(item => item.id)))] : []),
  ])
  await purge(c, 'projects', [`/projects/${project.slug}`])
  return c.json({ ok: true, deletedImages: deletable.length })
})

export default app
