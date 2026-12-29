import type { Context } from 'hono'
import type { ContentfulStatusCode } from 'hono/utils/http-status'
import type { z } from 'zod'
import { eq } from 'drizzle-orm'
import { fieldErrors } from '@/lib/validation'
import { getDb } from '../db/client'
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
  slug: 'Slug sudah dipakai',
  name: 'Nama sudah dipakai',
  platform: 'Platform ini sudah punya tautan',
  public_id: 'Gambar ini sudah tercatat',
}

/** Menerjemahkan galat `UNIQUE constraint failed: tabel.kolom` dari D1 menjadi 409. */
export function uniqueViolation(error: unknown) {
  let current: unknown = error
  while (current instanceof Error) {
    const match = /UNIQUE constraint failed: \w+\.(\w+)/.exec(current.message)
    if (match) {
      const column = match[1]!
      const field = column === 'public_id' ? 'publicId' : column
      return new ApiError(409, UNIQUE_FIELDS[column] ?? 'Data sudah ada', { [field]: UNIQUE_FIELDS[column] ?? 'Nilai sudah dipakai' })
    }
    current = current.cause
  }
  return null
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
