import type { Context } from 'hono'
import type { ContentfulStatusCode } from 'hono/utils/http-status'
import type { z } from 'zod'
import { and, eq, gte, lt, or } from 'drizzle-orm'
import type { BatchItem } from 'drizzle-orm/batch'
import type { SQLiteColumn, SQLiteTable } from 'drizzle-orm/sqlite-core'
import { slugify } from '@/lib/slug'
import { fieldErrors, reorderSchema } from '@/lib/validation'
import { getDb, type Db } from '../db/client'
import { categories } from '../db/schema'
import { purgePaths } from '../cache'
import { getPublicPaths } from '../queries/public'

export class ApiError extends Error {
  constructor(public status: ContentfulStatusCode, message: string, public fields?: Record<string, string>) {
    super(message)
  }
}

/** Membaca body JSON dan memvalidasinya dengan skema Zod bersama (lib/validation.ts). */
export async function validate<S extends z.ZodType>(c: Context, schema: S): Promise<z.output<S>> {
  const body = await c.req.json().catch(() => {
    throw new ApiError(400, 'Body harus berupa JSON')
  })
  const result = schema.safeParse(body)
  if (!result.success) throw new ApiError(422, 'Periksa kembali isian form', fieldErrors(result.error))
  return result.data
}

export function paramId(c: Context) {
  const id = Number(c.req.param('id'))
  if (!Number.isInteger(id) || id <= 0) throw new ApiError(400, 'ID tidak valid')
  return id
}

export function notFound(what = 'Data'): never {
  throw new ApiError(404, `${what} tidak ditemukan`)
}

const UNIQUE_FIELDS: Record<string, string> = {
  slug: 'Alamat ini sudah dipakai',
  name: 'Nama sudah dipakai',
  platform: 'Platform ini sudah ada',
  public_id: 'Gambar ini sudah tercatat',
}

/** Menerjemahkan galat `UNIQUE constraint failed: tabel.kolom` dari D1 menjadi 409. */
export function uniqueViolation(error: unknown) {
  let current: unknown = error
  while (current instanceof Error) {
    const match = /UNIQUE constraint failed: (\w+)\.(\w+)/.exec(current.message)
    if (match) {
      // Slug teknologi dibuat dari namanya, jadi bentrok slug berarti namanya terlalu mirip.
      const column = match[1] === 'technologies' ? 'name' : match[2]!
      const field = column === 'public_id' ? 'publicId' : column
      return new ApiError(409, UNIQUE_FIELDS[column] ?? 'Data sudah ada', { [field]: UNIQUE_FIELDS[column] ?? 'Nilai sudah dipakai' })
    }
    current = current.cause
  }
  return null
}

/** `db.batch()` untuk daftar statement yang panjangnya baru diketahui saat berjalan. */
export async function runBatch(db: Db, statements: BatchItem<'sqlite'>[]) {
  if (statements.length) await db.batch(statements as [BatchItem<'sqlite'>, ...BatchItem<'sqlite'>[]])
}

/** Menyimpan urutan tampil dari body `[{ id, sortOrder }]`. */
export async function saveOrder(c: Context, table: SQLiteTable & { id: SQLiteColumn; sortOrder: SQLiteColumn }) {
  const items = await validate(c, reorderSchema)
  const db = getDb()
  await runBatch(db, items.map(item => db.update(table).set({ sortOrder: item.sortOrder } as never).where(eq(table.id, item.id))))
}

/**
 * Alamat halaman dari judul atau nama, dengan nomor di belakang bila sudah dipakai (`judul-sama-2`).
 * Dibuat sekali saat data ditambahkan. Mengubah judul tidak mengubahnya, jadi tautan yang sudah dibagikan tetap jalan.
 */
export async function uniqueSlug(table: SQLiteTable & { slug: SQLiteColumn }, source: string) {
  const base = slugify(source, 75) || 'halaman'
  // Rentang, bukan LIKE: D1 menolak pola LIKE di atas 50 karakter. Titik adalah karakter tepat setelah tanda hubung.
  const rows = await getDb().select({ slug: table.slug }).from(table)
    .where(or(eq(table.slug, base), and(gte(table.slug, `${base}-`), lt(table.slug, `${base}.`))))
  const taken = new Set(rows.map(row => row.slug))
  let slug = base
  for (let number = 2; taken.has(slug); number++) slug = `${base}-${number}`
  return slug
}

export const touch = () => ({ updatedAt: new Date() })

/** Kategori proyek/sertifikat harus ada di tabel `categories`. */
export async function assertCategoryExists(categoryId: number) {
  const [row] = await getDb().select({ id: categories.id }).from(categories).where(eq(categories.id, categoryId)).limit(1)
  if (!row) throw new ApiError(422, 'Periksa kembali isian form', { categoryId: 'Pilih kategori yang tersedia' })
}

export type PurgeScope = 'landing' | 'projects' | 'credentials' | 'all'

/**
 * Membersihkan cache halaman publik yang terdampak (FR-A08).
 * `extra` untuk URL yang tidak lagi terdaftar, misalnya slug lama atau item yang baru di-draft/hapus.
 */
export async function purge(c: Context, scope: PurgeScope, extra: string[] = []) {
  try {
    const origin = new URL(c.req.url).origin
    const paths = new Set<string>(['/', ...extra])
    if (scope !== 'landing') {
      const publicPaths = await getPublicPaths()
      if (scope === 'projects' || scope === 'all') {
        paths.add('/projects')
        publicPaths.categoryFilters.forEach(path => paths.add(path))
        publicPaths.projects.forEach(path => paths.add(path))
      }
      if (scope === 'credentials' || scope === 'all') {
        paths.add('/certifications')
        publicPaths.credentialCategoryFilters.forEach(path => paths.add(path))
        publicPaths.credentials.forEach(path => paths.add(path))
      }
    }
    await purgePaths(origin, paths)
  } catch (error) {
    console.error('Purge cache gagal', error)
  }
}
