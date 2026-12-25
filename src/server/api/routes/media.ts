import { Hono } from 'hono'
import { eq } from 'drizzle-orm'
import { mediaAltSchema, mediaRecordSchema, mediaSignSchema } from '@/lib/validation'
import { getDb } from '../../db/client'
import { media } from '../../db/schema'
import { destroyAsset, signUpload } from '../../cloudinary'
import { toAdminMedia } from '../../queries/admin'
import { ApiError, notFound, paramId, purge, uniqueViolation, validate } from '../helpers'

const app = new Hono()

/** Signature untuk signed upload dari browser langsung ke Cloudinary. */
app.post('/sign', async c => {
  const { folder } = await validate(c, mediaSignSchema)
  return c.json(await signUpload(folder))
})

/** Mencatat hasil upload Cloudinary ke tabel `media`. */
app.post('/', async c => {
  const data = await validate(c, mediaRecordSchema)
  try {
    const [row] = await getDb().insert(media).values({
      publicId: data.public_id,
      version: data.version,
      format: data.format,
      bytes: data.bytes,
      width: data.width ?? null,
      height: data.height ?? null,
      alt: data.alt,
    }).returning()
    return c.json(toAdminMedia(row!), 201)
  } catch (error) {
    throw uniqueViolation(error) ?? error
  }
})

/** Mengubah teks alternatif (`''` = dekoratif). */
app.patch('/:id', async c => {
  const id = paramId(c)
  const { alt } = await validate(c, mediaAltSchema)
  const [row] = await getDb().update(media).set({ alt }).where(eq(media.id, id)).returning()
  if (!row) notFound('Gambar')
  await purge(c, 'all')
  return c.json(toAdminMedia(row))
})

/** Menghapus aset di Cloudinary lalu baris `media`. */
app.delete('/:id', async c => {
  const id = paramId(c)
  const db = getDb()
  const [row] = await db.select().from(media).where(eq(media.id, id)).limit(1)
  if (!row) notFound('Gambar')
  try {
    await destroyAsset(row.publicId)
  } catch {
    throw new ApiError(502, 'Gagal menghapus gambar di Cloudinary, coba lagi.')
  }
  await db.delete(media).where(eq(media.id, id))
  await purge(c, 'all')
  return c.json({ ok: true })
})

export default app
