import { Hono } from 'hono'
import { asc, eq, max } from 'drizzle-orm'
import type { SQLiteColumn, SQLiteTable } from 'drizzle-orm/sqlite-core'
import type { z } from 'zod'
import { getDb } from '../../db/client'
import { removeUnusedMedia } from '../../media'
import { notFound, paramId, saveOrder, uniqueSlug, validate } from '../helpers'

type ResourceTable = SQLiteTable & { id: SQLiteColumn; sortOrder: SQLiteColumn }
export type ResourceRow = Record<string, unknown> & { id: number }

type Options<S extends z.ZodType> = {
  table: ResourceTable
  schema: S
  label: string
  /** Query daftar bila butuh kolom tambahan, misalnya jumlah pemakaian. Default: semua kolom tabel. */
  list?: () => Promise<unknown>
  /** Isian sumber alamat halaman (kolom `slug`), misalnya judul. */
  slugFrom?: string
  /** Kolom `created_at` dan `updated_at` ada di tabel ini. */
  timestamps?: boolean
  /** Gambar yang dipakai sebuah baris; yang dilepas ikut dihapus dari Cloudinary. */
  media?: (row: ResourceRow) => (number | null)[]
  /** Pemeriksaan sebelum simpan (misalnya kategori harus ada). Lempar ApiError untuk menolak. */
  beforeSave?: (data: Record<string, unknown>) => Promise<void>
  /** Melengkapi isian baris baru, misalnya logo yang dicari otomatis. */
  beforeCreate?: (data: Record<string, unknown>) => Promise<void>
  /** Pemeriksaan sebelum hapus (misalnya masih dipakai). Lempar ApiError untuk menolak. */
  beforeDelete?: (row: ResourceRow) => Promise<void>
}

/**
 * CRUD + reorder untuk semua menu dengan pola yang sama: kategori, sertifikat, sosial, timeline, teknologi, skill.
 * Galat kolom unik (misalnya nama ganda) diterjemahkan di `app.onError`.
 */
export function resourceRoutes<S extends z.ZodType>({ table, schema, label, list, slugFrom, timestamps = false, media, beforeSave, beforeCreate, beforeDelete }: Options<S>) {
  const app = new Hono()
  // Tipe tabel generik: Drizzle tidak bisa menyimpulkan kolom spesifik di sini.
  const t = table as any

  const find = async (id: number): Promise<ResourceRow> => {
    const [row] = await getDb().select().from(t).where(eq(table.id, id)).limit(1)
    return row ? row as ResourceRow : notFound(label)
  }

  app.get('/', async c => c.json(list ? await list() : await getDb().select().from(t).orderBy(asc(table.sortOrder), asc(table.id))))

  app.post('/', async c => {
    const data = await validate(c, schema) as Record<string, unknown>
    await beforeSave?.(data)
    await beforeCreate?.(data)
    const db = getDb()
    const [last] = await db.select({ value: max(table.sortOrder) }).from(t)
    const now = new Date()
    const rows = await db.insert(t).values({
      ...data,
      ...(slugFrom ? { slug: await uniqueSlug(t, String(data[slugFrom])) } : {}),
      sortOrder: last?.value == null ? 0 : Number(last.value) + 1,
      ...(timestamps ? { createdAt: now, updatedAt: now } : {}),
    }).returning() as ResourceRow[]
    return c.json(rows[0], 201)
  })

  app.patch('/reorder', async c => {
    await saveOrder(c, table)
    return c.json({ ok: true })
  })

  app.get('/:id', async c => c.json(await find(paramId(c))))

  app.put('/:id', async c => {
    const id = paramId(c)
    const data = await validate(c, schema) as Record<string, unknown>
    await beforeSave?.(data)
    const previous = await find(id)
    const [updated] = await getDb().update(t).set({ ...data, ...(timestamps ? { updatedAt: new Date() } : {}) })
      .where(eq(table.id, id)).returning() as ResourceRow[]
    if (media) await removeUnusedMedia(media(previous))
    return c.json(updated)
  })

  app.delete('/:id', async c => {
    const row = await find(paramId(c))
    await beforeDelete?.(row)
    await getDb().delete(t).where(eq(table.id, row.id))
    if (media) await removeUnusedMedia(media(row))
    return c.json({ ok: true })
  })

  return app
}
