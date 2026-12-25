import { Hono } from 'hono'
import { z } from 'zod'
import { renderMarkdown } from '../../markdown'
import { validate } from '../helpers'

const app = new Hono()

/** Pratinjau editor Markdown: hasil render + sanitasi yang sama dengan halaman publik. */
app.post('/', async c => {
  const { markdown } = await validate(c, z.object({ markdown: z.string().max(100_000) }))
  return c.json({ html: renderMarkdown(markdown) })
})

export default app
