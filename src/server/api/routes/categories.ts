import { count, eq } from 'drizzle-orm'
import { categorySchema } from '@/lib/validation'
import { listPath } from '@/lib/paths'
import { getDb } from '../../db/client'
import { categories, credentials, projects } from '../../db/schema'
import { getAdminCategories } from '../../queries/admin'
import { ApiError } from '../helpers'
import { resourceRoutes } from './resource'

// Kategori dipakai bersama oleh proyek dan sertifikat. Yang masih dipakai tidak bisa dihapus.
export default resourceRoutes({
  table: categories,
  schema: categorySchema,
  label: 'Kategori',
  scope: 'all',
  list: getAdminCategories,
  slugFrom: 'name',
  paths: row => [listPath('/projects', String(row.slug)), listPath('/certifications', String(row.slug))],
  beforeDelete: async row => {
    const db = getDb()
    const [[usedProjects], [usedCredentials]] = await db.batch([
      db.select({ total: count() }).from(projects).where(eq(projects.categoryId, row.id)),
      db.select({ total: count() }).from(credentials).where(eq(credentials.categoryId, row.id)),
    ])
    const usage = [
      usedProjects?.total && `${usedProjects.total} proyek`,
      usedCredentials?.total && `${usedCredentials.total} sertifikat`,
    ].filter(Boolean).join(' dan ')
    if (usage) throw new ApiError(409, `Kategori "${row.name}" masih dipakai ${usage}. Pindahkan dulu ke kategori lain.`)
  },
})
