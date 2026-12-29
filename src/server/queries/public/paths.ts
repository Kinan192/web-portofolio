// URL publik yang perlu di-purge dari cache setelah admin menulis data.

import { and, count, eq, isNotNull } from 'drizzle-orm'
import { getDb } from '../../db/client'
import { categories, credentials, projects } from '../../db/schema'
import { listPath } from '@/lib/paths'
import { PAGE_SIZE } from '@/lib/constants'
import { published } from './shared'

/** Semua URL publik, dipakai untuk purge cache setelah admin menulis data. */
export async function getPublicPaths() {
  const db = getDb()
  const [projectRows, categoryRows, credentialRows, projectCounts, credentialCounts] = await db.batch([
    db.select({ slug: projects.slug }).from(projects).where(published),
    db.select({ id: categories.id, slug: categories.slug }).from(categories),
    db.select({ slug: credentials.slug }).from(credentials).where(and(eq(credentials.status, 'published'), isNotNull(credentials.summary))),
    db.select({ categoryId: projects.categoryId, value: count() }).from(projects).where(published).groupBy(projects.categoryId),
    db.select({ categoryId: credentials.categoryId, value: count() }).from(credentials).where(eq(credentials.status, 'published')).groupBy(credentials.categoryId),
  ])
  // URL daftar beserta halaman 2..N (format sama dengan tautan pagination, lihat lib/paths.ts).
  const listPaths = (base: '/projects' | '/certifications', counts: { categoryId: number | null; value: number }[]) => {
    const pages = (total: number) => Math.max(1, Math.ceil(total / PAGE_SIZE))
    const paths: string[] = []
    const all = counts.reduce((sum, row) => sum + row.value, 0)
    for (let page = 2; page <= pages(all); page++) paths.push(listPath(base, null, page))
    for (const category of categoryRows) {
      const total = counts.find(row => row.categoryId === category.id)?.value ?? 0
      if (total === 0) continue // kategori tanpa isi tidak tampil sebagai filter
      for (let page = 1; page <= pages(total); page++) paths.push(listPath(base, category.slug, page))
    }
    return paths
  }
  return {
    projects: projectRows.map(row => `/projects/${row.slug}`),
    categoryFilters: listPaths('/projects', projectCounts),
    credentialCategoryFilters: listPaths('/certifications', credentialCounts),
    credentials: credentialRows.map(row => `/certifications/${row.slug}`),
  }
}
