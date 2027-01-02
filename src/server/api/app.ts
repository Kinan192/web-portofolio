import { Hono } from 'hono'
import { skillSchema, socialLinkSchema, technologySchema, timelineEntrySchema } from '@/lib/validation'
import { skills, socialLinks, technologies, timelineEntries } from '../db/schema'
import { getAuth } from '../auth'
import { getAdminTechnologies, getSearchIndex } from '../queries/admin'
import { ApiError, uniqueViolation } from './helpers'
import categoryRoutes from './routes/categories'
import credentialRoutes from './routes/credentials'
import markdown from './routes/markdown'
import mediaRoutes from './routes/media'
import profile from './routes/profile'
import projects from './routes/projects'
import { resourceRoutes } from './routes/resource'
import { iconFor } from '../technologyIcons'

// Autentikasi /api/admin/* dicek di src/middleware.ts sebelum request sampai ke sini.
const app = new Hono().basePath('/api')

app.on(['GET', 'POST'], '/auth/*', c => getAuth().handler(c.req.raw))
app.get('/admin/search', async c => c.json(await getSearchIndex()))
app.route('/admin/projects', projects)
app.route('/admin/categories', categoryRoutes)
app.route('/admin/media', mediaRoutes)
app.route('/admin/profile', profile)
app.route('/admin/markdown', markdown)
app.route('/admin/credentials', credentialRoutes)
// Menu sederhana: CRUD + reorder yang sama (routes/resource.ts).
app.route('/admin/socials', resourceRoutes({ table: socialLinks, schema: socialLinkSchema, label: 'Tautan sosial' }))
app.route('/admin/timeline', resourceRoutes({ table: timelineEntries, schema: timelineEntrySchema, label: 'Timeline' }))
app.route('/admin/skills', resourceRoutes({ table: skills, schema: skillSchema, label: 'Skill' }))
app.route('/admin/technologies', resourceRoutes({ table: technologies, schema: technologySchema, label: 'Teknologi', list: getAdminTechnologies,
  beforeCreate: async data => { data.devicon ||= await iconFor(String(data.name)) } }))

app.notFound(c => c.json({ error: 'Endpoint tidak ditemukan' }, 404))

app.onError((error, c) => {
  const known = error instanceof ApiError ? error : uniqueViolation(error)
  if (known) return c.json({ error: known.message, fields: known.fields }, known.status)
  console.error(error)
  return c.json({ error: 'Terjadi kesalahan di server' }, 500)
})

export default app
