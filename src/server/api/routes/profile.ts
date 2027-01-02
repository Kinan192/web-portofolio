import { Hono } from 'hono'
import { eq } from 'drizzle-orm'
import { CV_MAX_BYTES } from '@/lib/constants'
import { profileSchema } from '@/lib/validation'
import { cvExists, cvVersion, isPdf, removeUnusedCvs, storeCv } from '../../cv'
import { getDb } from '../../db/client'
import { profile } from '../../db/schema'
import { removeUnusedMedia } from '../../media'
import { getAdminProfile } from '../../queries/admin'
import { ApiError, notFound, touch, validate } from '../helpers'

const app = new Hono()

app.get('/', async c => {
  const row = await getAdminProfile()
  return row ? c.json(row) : notFound('Profil')
})

app.put('/', async c => {
  const data = await validate(c, profileSchema)
  const version = cvVersion(data.cvUrl)
  if (version && !await cvExists(version)) throw new ApiError(422, 'Periksa kembali isian form', { cvUrl: 'File CV tidak ditemukan. Unggah lagi.' })
  const db = getDb()
  const [previous] = await db.select({ photo: profile.photoMediaId, about: profile.aboutPhotoMediaId }).from(profile).where(eq(profile.id, 1)).limit(1)
  if (!previous) notFound('Profil')
  await db.update(profile).set({ ...data, ...touch() }).where(eq(profile.id, 1))
  await removeUnusedMedia([previous.photo, previous.about])
  await removeUnusedCvs(data.cvUrl)
  return c.json(await getAdminProfile())
})

/** Body berisi PDF apa adanya. Jawabannya alamat CV untuk disimpan bersama profil. */
app.post('/cv', async c => {
  const tooLarge = () => new ApiError(413, 'Ukuran CV maksimal 10 MB.')
  if (Number(c.req.header('content-length')) > CV_MAX_BYTES) throw tooLarge()
  const bytes = new Uint8Array(await c.req.arrayBuffer())
  if (bytes.length > CV_MAX_BYTES) throw tooLarge()
  if (!isPdf(bytes)) throw new ApiError(422, 'File ini bukan PDF.')
  const [owner] = await getDb().select({ name: profile.name }).from(profile).where(eq(profile.id, 1)).limit(1)
  if (!owner) notFound('Profil')
  return c.json({ url: await storeCv(bytes, owner.name) }, 201)
})

export default app
