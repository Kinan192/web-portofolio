import { Hono } from 'hono'
import { asc, count, eq, max } from 'drizzle-orm'
import type { BatchItem } from 'drizzle-orm/batch'
import { categorySchema, reorderSchema } from '@/lib/validation'
import { listPath } from '@/lib/paths'
import { getDb } from '../../db/client'
import { categories, credentials, projects } from '../../db/schema'
import { ApiError, notFound, paramId, purge, uniqueViolation, validate } from '../helpers'

// Kategori umum untuk proyek & sertifikat (foreign key `category_id`). Mengganti nama cukup
// di satu baris; kategori yang masih dipakai tidak bisa dihapus.
const app = new Hono()

const write = async <T>(run: () => Promise<T>) => {
  try {
    return await run()
  } catch (error) {
    throw uniqueViolation(error) ?? error
  }
}

app.get('/', async c => c.json(await getDb().select().from(categories).orderBy(asc(categories.sortOrder), asc(categories.id))))

app.post('/', async c => {
  const data = await validate(c, categorySchema)
  const db = getDb()
  const [last] = await db.select({ value: max(categories.sortOrder) }).from(categories)
  const [created] = await write(() => db.insert(categories).values({ ...data, sortOrder: last?.value == null ? 0 : last.value + 1 }).returning())
  await purge(c, 'all')
  return c.json(created, 201)
})

app.patch('/reorder', async c => {
  const items = await validate(c, reorderSchema)
  const db = getDb()
  if (items.length) {
    const statements = items.map(item => db.update(categories).set({ sortOrder: item.sortOrder }).where(eq(categories.id, item.id)))
    await db.batch(statements as unknown as [BatchItem<'sqlite'>, ...BatchItem<'sqlite'>[]])
  }
  await purge(c, 'all')
  return c.json({ ok: true })
})

app.put('/:id', async c => {
  const id = paramId(c)
  const data = await validate(c, categorySchema)
  const db = getDb()
  const [existing] = await db.select().from(categories).where(eq(categories.id, id)).limit(1)
  if (!existing) notFound('Kategori')
  await write(() => db.update(categories).set(data).where(eq(categories.id, id)))
  await purge(c, 'all', [listPath('/projects', existing.slug), listPath('/certifications', existing.slug)])
  return c.json({ id, ...data, sortOrder: existing.sortOrder })
})

app.delete('/:id', async c => {
  const id = paramId(c)
  const db = getDb()
  const [existing] = await db.select().from(categories).where(eq(categories.id, id)).limit(1)
  if (!existing) notFound('Kategori')
  const [[usedProjects], [usedCredentials]] = await db.batch([
    db.select({ value: count() }).from(projects).where(eq(projects.categoryId, id)),
    db.select({ value: count() }).from(credentials).where(eq(credentials.categoryId, id)),
  ])
  const projectCount = usedProjects?.value ?? 0
  const credentialCount = usedCredentials?.value ?? 0
  if (projectCount || credentialCount) {
    const usage = [projectCount && `${projectCount} proyek`, credentialCount && `${credentialCount} sertifikat`].filter(Boolean).join(' dan ')
    throw new ApiError(409, `Kategori "${existing.name}" masih dipakai ${usage}. Pindahkan dulu ke kategori lain.`)
  }
  await db.delete(categories).where(eq(categories.id, id))
  await purge(c, 'all', [listPath('/projects', existing.slug), listPath('/certifications', existing.slug)])
  return c.json({ ok: true })
})

export default app
