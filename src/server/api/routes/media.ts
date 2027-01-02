import { Hono } from 'hono'
import { eq } from 'drizzle-orm'
import { mediaRecordSchema, mediaSignSchema } from '@/lib/validation'
import { getDb } from '../../db/client'
import { media } from '../../db/schema'
import { destroyAsset, isUploadReady, signUpload } from '../../cloudinary'
import { mediaInUse } from '../../media'
import { toAdminMedia } from '../../queries/admin'
import { ApiError, notFound, paramId, validate } from '../helpers'

const app = new Hono()

/** Signature untuk signed upload dari browser langsung ke Cloudinary. */
app.post('/sign', async c => {
  const { folder } = await validate(c, mediaSignSchema)
  if (!isUploadReady()) throw new ApiError(503, 'Unggah gambar belum aktif karena akun Cloudinary belum diatur.')
  return c.json(await signUpload(folder))
})

/** Mencatat hasil upload Cloudinary ke tabel `media`. */
app.post('/', async c => {
  const { public_id: publicId, ...data } = await validate(c, mediaRecordSchema)
  const [row] = await getDb().insert(media).values({ ...data, publicId }).returning()
  return c.json(toAdminMedia(row!), 201)
})

/** Membuang unggahan yang batal dipakai. Gambar yang sudah tersimpan di proyek, sertifikat, atau profil dihapus lewat penyimpanan form. */
app.delete('/:id', async c => {
  const id = paramId(c)
  const db = getDb()
  const [row] = await db.select().from(media).where(eq(media.id, id)).limit(1)
  if (!row) notFound('Gambar')
  if ((await mediaInUse([id])).size) throw new ApiError(409, 'Gambar masih dipakai. Lepas dari proyek, sertifikat, atau profil, lalu simpan.')
  try {
    await destroyAsset(row.publicId)
  } catch {
    throw new ApiError(502, 'Gagal menghapus gambar di Cloudinary, coba lagi.')
  }
  await db.delete(media).where(eq(media.id, id))
  return c.json({ ok: true })
})

export default app
