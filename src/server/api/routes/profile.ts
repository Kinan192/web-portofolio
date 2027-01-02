import { Hono } from 'hono'
import { eq } from 'drizzle-orm'
import { profileSchema } from '@/lib/validation'
import { getDb } from '../../db/client'
import { profile } from '../../db/schema'
import { removeUnusedMedia } from '../../media'
import { getAdminProfile } from '../../queries/admin'
import { notFound, purge, touch, validate } from '../helpers'

const app = new Hono()

app.get('/', async c => {
  const row = await getAdminProfile()
  return row ? c.json(row) : notFound('Profil')
})

app.put('/', async c => {
  const data = await validate(c, profileSchema)
  const db = getDb()
  const [previous] = await db.select({ photo: profile.photoMediaId, about: profile.aboutPhotoMediaId }).from(profile).where(eq(profile.id, 1)).limit(1)
  if (!previous) notFound('Profil')
  await db.update(profile).set({ ...data, ...touch() }).where(eq(profile.id, 1))
  await removeUnusedMedia([previous.photo, previous.about])
  await purge(c, 'all')
  return c.json(await getAdminProfile())
})

export default app
