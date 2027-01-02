import { inArray } from 'drizzle-orm'
import { findIcon } from '@/lib/iconSearch'
import { technologySlug } from '@/lib/slug'
import { knownIcon } from '@/lib/techIcons'
import type { Db } from './db/client'
import { technologies } from './db/schema'

/** Logo untuk teknologi baru: dari daftar bawaan, lalu dicari. Tanpa hasil, teknologi tetap tersimpan tanpa logo. */
export const iconFor = async (name: string) => knownIcon(name) ?? await findIcon(name)

/** Logo untuk nama yang belum ada di menu Teknologi (ditambahkan lewat form proyek). */
export async function iconsForNew(db: Db, names: string[]) {
  if (!names.length) return new Map<string, string | null>()
  const existing = new Set((await db.select({ slug: technologies.slug }).from(technologies).where(inArray(technologies.slug, names.map(technologySlug)))).map(row => row.slug))
  const added = names.filter(name => !existing.has(technologySlug(name)))
  return new Map(await Promise.all(added.map(async name => [name, await iconFor(name)] as const)))
}
