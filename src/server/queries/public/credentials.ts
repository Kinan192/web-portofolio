// Daftar sertifikat (filter kategori + pagination) dan halaman detail sertifikat.

import { and, asc, count, desc, eq, ne, sql } from 'drizzle-orm'
import { getDb } from '../../db/client'
import { categories, credentials, media, profile } from '../../db/schema'
import { toImageView } from '../../cloudinary'
import { PAGE_SIZE } from '@/lib/constants'
import { byId, footerSocialsQuery, pageInfo, requireProfile, siteView, toPage } from './shared'

export async function getCredentialsPage(categorySlug: string | null, requestedPage = 1) {
  const db = getDb()
  const page = toPage(requestedPage)
  const publishedCredential = eq(credentials.status, 'published')
  const filter = categorySlug ? and(publishedCredential, eq(categories.slug, categorySlug)) : publishedCredential
  const [profileRows, footerRows, rows, filterRows, totalRows, mediaRows] = await db.batch([
    db.select().from(profile).where(eq(profile.id, 1)).limit(1),
    footerSocialsQuery(db),
    // Alias wajib: batch D1 memetakan hasil per nama kolom, jadi dua kolom `slug` akan bertabrakan.
    db.select({
      credential: credentials,
      category: sql<string | null>`${categories.name}`.as('category_name'),
      categorySlug: sql<string | null>`${categories.slug}`.as('category_slug'),
    }).from(credentials)
      .leftJoin(categories, eq(categories.id, credentials.categoryId))
      .where(filter).orderBy(asc(credentials.sortOrder), desc(credentials.issuedYear), desc(credentials.issuedMonth), asc(credentials.id))
      .limit(PAGE_SIZE).offset((page - 1) * PAGE_SIZE),
    // Hanya kategori yang punya sertifikat published.
    db.select({ name: categories.name, slug: categories.slug }).from(categories)
      .where(sql`exists (select 1 from ${credentials} where ${credentials.categoryId} = ${categories.id} and ${credentials.status} = 'published')`)
      .orderBy(asc(categories.sortOrder), asc(categories.name)),
    db.select({ value: count() }).from(credentials).leftJoin(categories, eq(categories.id, credentials.categoryId)).where(filter),
    db.select().from(media).where(sql`${media.id} in (select ${credentials.imageMediaId} from ${credentials} where ${credentials.status} = 'published')`),
  ])
  const mediaById = byId(mediaRows)
  return {
    site: siteView(requireProfile(profileRows), footerRows),
    credentials: rows.map(row => ({
      ...row.credential,
      category: row.category,
      categorySlug: row.categorySlug,
      image: toImageView(mediaById.get(row.credential.imageMediaId ?? -1), 800, row.credential.title),
    })),
    filters: filterRows,
    ...pageInfo(page, totalRows[0]?.value ?? 0),
  }
}

export async function getCredentialDetail(slug: string) {
  const db = getDb()
  const [profileRows, footerRows, rows] = await db.batch([
    db.select().from(profile).where(eq(profile.id, 1)).limit(1),
    footerSocialsQuery(db),
    db.select().from(credentials)
      .where(and(eq(credentials.slug, slug), eq(credentials.status, 'published')))
      .limit(1),
  ])
  const credential = rows[0]
  if (!credential) return null
  const [categoryRows, others, [image]] = await db.batch([
    db.select({ name: categories.name, slug: categories.slug }).from(categories).where(eq(categories.id, credential.categoryId ?? -1)).limit(1),
    db.select({ slug: credentials.slug, title: credentials.title, issuer: credentials.issuer }).from(credentials)
      .where(and(eq(credentials.status, 'published'), ne(credentials.id, credential.id)))
      .orderBy(asc(credentials.sortOrder), asc(credentials.id)).limit(3),
    db.select().from(media).where(eq(media.id, credential.imageMediaId ?? -1)).limit(1),
  ])
  return {
    site: siteView(requireProfile(profileRows), footerRows),
    credential: { ...credential, category: categoryRows[0]?.name ?? null },
    categorySlug: categoryRows[0]?.slug ?? null,
    image: toImageView(image, 800, credential.title),
    fullImage: toImageView(image, 1600, credential.title),
    others,
  }
}

export type CredentialListItem = Awaited<ReturnType<typeof getCredentialsPage>>['credentials'][number]
