import { Hono } from 'hono'
import { eq } from 'drizzle-orm'
import { profileSchema } from '@/lib/validation'
import { getDb } from '../../db/client'
import { profile } from '../../db/schema'
import { getAdminProfile } from '../../queries/admin'
import { notFound, purge, touch, validate } from '../helpers'

const app = new Hono()

app.get('/', async c => {
  const row = await getAdminProfile()
  return row ? c.json(row) : notFound('Profil')
})

app.put('/', async c => {
  const data = await validate(c, profileSchema)
  const [row] = await getDb().update(profile).set({ ...data, ...touch() }).where(eq(profile.id, 1)).returning()
  if (!row) notFound('Profil')
  await purge(c, 'all')
  return c.json(await getAdminProfile())
})

export default app
