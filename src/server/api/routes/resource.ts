import { Hono } from 'hono'
import { asc, eq, max } from 'drizzle-orm'
import type { BatchItem } from 'drizzle-orm/batch'
import type { SQLiteColumn, SQLiteTable } from 'drizzle-orm/sqlite-core'
import type { z } from 'zod'
import { reorderSchema } from '@/lib/validation'
import { getDb } from '../../db/client'
import { notFound, paramId, purge, uniqueViolation, validate, type PurgeScope } from '../helpers'

type ResourceTable = SQLiteTable & { id: SQLiteColumn; sortOrder: SQLiteColumn; slug?: SQLiteColumn }

type Options<S extends z.ZodType> = {
  table: ResourceTable
  schema: S
  label: string
  scope: PurgeScope
  /** Path publik item (untuk purge slug lama), misalnya `/certifications/<slug>`. */
  itemPath?: (row: Record<string, unknown>) => string | null
  /** Kolom `updated_at` di tabel ini. */
  timestamps?: boolean
  /** Pemeriksaan tambahan sebelum insert/update (misalnya kategori harus ada). */
  check?: (data: Record<string, unknown>) => Promise<void>
}

/** CRUD + reorder dengan pola yang sama untuk kredensial, sosial, timeline, teknologi, dan skill. */
export function resourceRoutes<S extends z.ZodType>({ table, schema, label, scope, itemPath, timestamps = false, check }: Options<S>) {
  const app = new Hono()
  // Tipe tabel generik: Drizzle tidak bisa menyimpulkan kolom spesifik di sini.
  const t = table as any

  const findById = async (id: number) => {
    const [row] = await getDb().select().from(t).where(eq(table.id, id)).limit(1)
    return (row as Record<string, unknown> | undefined) ?? null
  }
  const write = async <T>(run: () => Promise<T>) => {
    try {
      return await run()
    } catch (error) {
      throw uniqueViolation(error) ?? error
    }
  }

  app.get('/', async c => c.json(await getDb().select().from(t).orderBy(asc(table.sortOrder), asc(table.id))))

  app.post('/', async c => {
    const data = await validate(c, schema) as Record<string, unknown>
    await check?.(data)
    const db = getDb()
    const [last] = await db.select({ value: max(table.sortOrder) }).from(t)
    const now = new Date()
    const rows = await write(() => db.insert(t).values({
      ...data,
      sortOrder: last?.value == null ? 0 : Number(last.value) + 1,
      ...(timestamps ? { createdAt: now, updatedAt: now } : {}),
    }).returning()) as Record<string, unknown>[]
    await purge(c, scope)
    return c.json(rows[0], 201)
  })

  app.patch('/reorder', async c => {
    const items = await validate(c, reorderSchema)
    const db = getDb()
    if (items.length) {
      const statements = items.map(item => db.update(t).set({ sortOrder: item.sortOrder }).where(eq(table.id, item.id)))
      await db.batch(statements as unknown as [BatchItem<'sqlite'>, ...BatchItem<'sqlite'>[]])
    }
    await purge(c, scope)
    return c.json({ ok: true })
  })

  app.get('/:id', async c => {
    const row = await findById(paramId(c))
    return row ? c.json(row) : notFound(label)
  })

  app.put('/:id', async c => {
    const id = paramId(c)
    const data = await validate(c, schema) as Record<string, unknown>
    await check?.(data)
    const existing = await findById(id)
    if (!existing) notFound(label)
    const [updated] = await write(() => getDb().update(t).set({ ...data, ...(timestamps ? { updatedAt: new Date() } : {}) })
      .where(eq(table.id, id)).returning()) as Record<string, unknown>[]
    const extra = [itemPath?.(existing), itemPath?.(updated as Record<string, unknown>)].filter((path): path is string => Boolean(path))
    await purge(c, scope, extra)
    return c.json(updated)
  })

  app.delete('/:id', async c => {
    const id = paramId(c)
    const existing = await findById(id)
    if (!existing) notFound(label)
    await getDb().delete(t).where(eq(table.id, id))
    await purge(c, scope, [itemPath?.(existing)].filter((path): path is string => Boolean(path)))
    return c.json({ ok: true })
  })

  return app
}
